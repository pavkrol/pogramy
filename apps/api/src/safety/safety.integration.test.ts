import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  graphql,
  resetDatabase,
  signInCookie,
  startApp,
  type TestApp,
} from "../../test/harness.js";
import { pairOf } from "../conversations/service.js";
import { MAX_BLOCKS_PER_HOUR, MAX_REPORTS_PER_DAY } from "./service.js";

let t: TestApp;

beforeAll(async () => {
  t = await startApp();
});

afterEach(async () => {
  await resetDatabase(t.db);
});

afterAll(async () => {
  await t.app.close();
});

let viewerCookie: string;
let viewerId: string;
let annaCookie: string;
let annaId: string;
let clubId: string;

const onboard = async (email: string) =>
  (
    await t.db.player.update({
      where: { email },
      data: { onboardedAt: new Date(), clubs: { create: [{ clubId }] } },
    })
  ).id;

const createPlayer = async (displayName: string, data: Record<string, unknown> = {}) =>
  (
    await t.db.player.create({
      data: {
        email: `${displayName.toLowerCase()}@example.com`,
        displayName,
        termsAcceptedAt: new Date(),
        onboardedAt: new Date(),
        ...data,
      },
    })
  ).id;

const inHours = (hours: number) => new Date(Date.now() + hours * 60 * 60 * 1000);

const invitation = (
  inviterId: string,
  inviteeId: string,
  status: "PENDING" | "ACCEPTED",
  hours = 24,
) =>
  t.db.invitation.create({
    data: {
      inviterId,
      inviteeId,
      clubId,
      slotStart: inHours(hours),
      slotEnd: inHours(hours + 1.5),
      status,
    },
  });

beforeEach(async () => {
  clubId = (await t.db.club.create({ data: { name: "Kortownia", city: "Gdynia" } })).id;
  viewerCookie = await signInCookie(t, "viewer@example.com");
  viewerId = await onboard("viewer@example.com");
  annaCookie = await signInCookie(t, "anna@example.com");
  annaId = await onboard("anna@example.com");
});

const BLOCK = `mutation ($playerId: ID!) { block(playerId: $playerId) { id isBlockedByMe } }`;
const UNBLOCK = `mutation ($playerId: ID!) { unblock(playerId: $playerId) { id isBlockedByMe } }`;
const PROFILE = `query ($id: ID!) { player(id: $id) { id isBlockedByMe canMessage } }`;
const INVITATIONS = `{ invitations { id status reason isNew } }`;
const REPORT = `mutation ($input: ReportPlayerInput!) { reportPlayer(input: $input) }`;

const block = async (playerId: string, cookie = viewerCookie) => {
  const response = await graphql<{ block: { id: string; isBlockedByMe: boolean } }>(
    t.app,
    BLOCK,
    { playerId },
    cookie,
  );
  return { player: response.data?.block, code: response.errors?.[0]?.extensions.code };
};

const profile = async (id: string, cookie: string) => {
  const response = await graphql<{
    player: { id: string; isBlockedByMe: boolean; canMessage: boolean };
  }>(t.app, PROFILE, { id }, cookie);
  return { player: response.data?.player, code: response.errors?.[0]?.extensions.code };
};

const invitationsOf = async (cookie: string) =>
  (
    await graphql<{
      invitations: { id: string; status: string; reason: string | null; isNew: boolean }[];
    }>(t.app, INVITATIONS, {}, cookie)
  ).data?.invitations;

const report = async (input: Record<string, unknown>, cookie = viewerCookie) => {
  const response = await graphql<{ reportPlayer: boolean }>(t.app, REPORT, { input }, cookie);
  return { result: response.data?.reportPlayer, code: response.errors?.[0]?.extensions.code };
};

describe("block (SEC-01)", () => {
  it("removes relationships and cancels future invitations both ways in one go", async () => {
    const [low, high] = [viewerId, annaId].sort();
    await t.db.friendship.create({ data: { playerAId: low ?? "", playerBId: high ?? "" } });
    await t.db.follow.create({ data: { followerId: annaId, followedId: viewerId } });
    await t.db.friendRequest.create({ data: { senderId: annaId, receiverId: viewerId } });
    const pending = await invitation(annaId, viewerId, "PENDING");
    const game = await invitation(viewerId, annaId, "ACCEPTED", 48);
    const played = await invitation(viewerId, annaId, "ACCEPTED", -24);

    expect((await block(annaId)).player).toEqual({ id: annaId, isBlockedByMe: true });

    expect(await t.db.friendship.count()).toBe(0);
    expect(await t.db.follow.count()).toBe(0);
    expect((await t.db.friendRequest.findFirstOrThrow()).status).toBe("CANCELLED");
    const rows = await t.db.invitation.findMany();
    expect(rows.find((row) => row.id === pending.id)).toMatchObject({
      status: "CANCELLED",
      reason: "BLOCKED",
      blockedById: viewerId,
    });
    expect(rows.find((row) => row.id === game.id)?.status).toBe("CANCELLED");
    expect(rows.find((row) => row.id === played.id)?.status).toBe("ACCEPTED");
  });

  it("hides the block from the blocked player (D-046)", async () => {
    await invitation(annaId, viewerId, "ACCEPTED");
    await block(annaId);

    expect((await invitationsOf(viewerCookie))?.[0]).toMatchObject({
      reason: "BLOCKED",
      isNew: false,
    });
    expect((await invitationsOf(annaCookie))?.[0]).toMatchObject({
      reason: "BY_INVITEE",
      isNew: true,
    });
    expect((await profile(viewerId, annaCookie)).code).toBe("NOT_FOUND");
  });

  it("keeps the blocked profile for the blocker, without messaging (D-086)", async () => {
    await block(annaId);

    expect((await profile(annaId, viewerCookie)).player).toEqual({
      id: annaId,
      isBlockedByMe: true,
      canMessage: false,
    });
  });

  it("refuses unknown, suspended players and the viewer", async () => {
    const suspendedId = await createPlayer("Bartek", { suspendedAt: new Date() });
    expect((await block(suspendedId)).code).toBe("NOT_FOUND");
    expect((await block(viewerId)).code).toBe("NOT_FOUND");
    expect((await block("01a10d75-0000-7000-8000-000000000000")).code).toBe("NOT_FOUND");
  });

  it("limits blocks per hour (SR-API-04)", async () => {
    await t.db.block.createMany({
      data: await Promise.all(
        Array.from({ length: MAX_BLOCKS_PER_HOUR }, async (_, index) => ({
          blockerId: viewerId,
          blockedId: await createPlayer(`Gracz${index}`),
        })),
      ),
    });
    expect((await block(annaId)).code).toBe("RATE_LIMITED");
  });
});

describe("unblock (SEC-01)", () => {
  it("removes only the block", async () => {
    await invitation(annaId, viewerId, "PENDING");
    await block(annaId);

    const response = await graphql<{ unblock: { id: string; isBlockedByMe: boolean } }>(
      t.app,
      UNBLOCK,
      { playerId: annaId },
      viewerCookie,
    );

    expect(response.data?.unblock).toEqual({ id: annaId, isBlockedByMe: false });
    expect(await t.db.block.count()).toBe(0);
    expect((await t.db.invitation.findFirstOrThrow()).status).toBe("CANCELLED");
    expect((await profile(viewerId, annaCookie)).player?.id).toBe(viewerId);
  });
});

describe("reportPlayer (SEC-02)", () => {
  it("stores a report from a profile", async () => {
    expect(await report({ playerId: annaId, category: "SPAM" })).toEqual({
      result: true,
      code: undefined,
    });
    expect(await t.db.report.findFirstOrThrow()).toMatchObject({
      reporterId: viewerId,
      reportedId: annaId,
      type: "ABUSE",
      category: "SPAM",
      body: null,
      conversationId: null,
    });
  });

  it("attaches a copy of the conversation (D-048)", async () => {
    const conversation = await t.db.conversation.create({
      data: { ...pairOf(viewerId, annaId), lastActivityAt: new Date() },
    });
    await t.db.message.create({
      data: { conversationId: conversation.id, authorId: annaId, body: "Obraźliwa wiadomość" },
    });

    await report({ playerId: annaId, category: "HARASSMENT", fromConversation: true });

    const stored = await t.db.report.findFirstOrThrow();
    expect(stored.conversationId).toBe(conversation.id);
    expect(stored.conversationSnapshot).toMatchObject([
      { authorId: annaId, body: "Obraźliwa wiadomość" },
    ]);
  });

  it("requires a description for „Inne” and refuses the viewer", async () => {
    expect((await report({ playerId: annaId, category: "OTHER" })).code).toBe("VALIDATION_FAILED");
    expect((await report({ playerId: annaId, category: "OTHER", body: " " })).code).toBe(
      "VALIDATION_FAILED",
    );
    expect((await report({ playerId: viewerId, category: "SPAM" })).code).toBe("NOT_FOUND");
    expect(await report({ playerId: annaId, category: "OTHER", body: "Podszywa się" })).toEqual({
      result: true,
      code: undefined,
    });
  });

  it("limits reports per day (SR-API-04)", async () => {
    await t.db.report.createMany({
      data: Array.from({ length: MAX_REPORTS_PER_DAY }, () => ({
        reporterId: viewerId,
        reportedId: annaId,
        type: "ABUSE" as const,
        category: "SPAM" as const,
      })),
    });
    expect((await report({ playerId: annaId, category: "SPAM" })).code).toBe("RATE_LIMITED");
  });
});
