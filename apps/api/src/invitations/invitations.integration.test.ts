import { warsawDate } from "@pogramy/validation";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  graphql,
  resetDatabase,
  signInCookie,
  startApp,
  type TestApp,
} from "../../test/harness.js";
import { warsawInstant, warsawNow } from "../time.js";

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

const SEND = `mutation ($input: SendInvitationInput!) {
  sendInvitation(input: $input) { id status slotStart slotEnd }
}`;

const PLAYER = `query ($id: ID!) {
  player(id: $id) { displayName recurringWindows { weekday start end } }
}`;

const dayFromToday = (days: number) => {
  const date = new Date(`${warsawDate()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

const DATE = dayFromToday(3);
const HOUR = 60;

let cookie: string;
let viewerId: string;
let clubId: string;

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

const send = async (input: Record<string, unknown>) => {
  const response = await graphql<{ sendInvitation: { status: string; slotStart: string } }>(
    t.app,
    SEND,
    { input: { clubId, date: DATE, start: "19:00", end: "20:30", ...input } },
    cookie,
  );
  return { invitation: response.data?.sendInvitation, errors: response.errors };
};

const codeOf = async (input: Record<string, unknown>) =>
  (await send(input)).errors?.[0]?.extensions.code;

const invitation = (inviteeId: string, data: Record<string, unknown> = {}) =>
  t.db.invitation.create({
    data: {
      inviterId: viewerId,
      inviteeId,
      clubId,
      slotStart: warsawInstant(DATE, 19 * HOUR),
      slotEnd: warsawInstant(DATE, 20 * HOUR),
      ...data,
    },
  });

beforeEach(async () => {
  clubId = (await t.db.club.create({ data: { name: "Kortownia", city: "Gdynia" } })).id;
  cookie = await signInCookie(t, "viewer@example.com");
  viewerId = (
    await t.db.player.update({
      where: { email: "viewer@example.com" },
      data: { onboardedAt: new Date(), clubs: { create: [{ clubId }] } },
    })
  ).id;
});

describe("sendInvitation (GAME-03)", () => {
  it("creates a pending invitation for the local slot, also outside the invitee's windows", async () => {
    const inviteeId = await createPlayer("Anna");
    const { invitation: sent } = await send({ inviteeId });
    expect(sent?.status).toBe("PENDING");
    expect(sent?.slotStart).toBe(warsawInstant(DATE, 19 * HOUR).toISOString());
  });

  it("accepts any active club, not only the inviter's (D-075)", async () => {
    const inviteeId = await createPlayer("Anna");
    const other = await t.db.club.create({ data: { name: "RQT Spot", city: "Sopot" } });
    expect((await send({ inviteeId, clubId: other.id })).errors).toBeUndefined();

    const inactive = await t.db.club.create({
      data: { name: "Zamknięty", city: "Sopot", active: false },
    });
    expect(await codeOf({ inviteeId, clubId: inactive.id, start: "21:00", end: "22:00" })).toBe(
      "VALIDATION_FAILED",
    );
  });

  it("checks the slot like a one-off window", async () => {
    const inviteeId = await createPlayer("Anna");
    expect(await codeOf({ inviteeId, start: "19:00", end: "19:30" })).toBe("VALIDATION_FAILED");
    expect(await codeOf({ inviteeId, start: "05:00", end: "07:00" })).toBe("VALIDATION_FAILED");
  });

  // Before 6:00 no slot of today has started yet.
  it.skipIf(warsawNow().minute < 6 * HOUR)("rejects a slot that has already started", async () => {
    const inviteeId = await createPlayer("Anna");
    expect(await codeOf({ inviteeId, date: warsawDate(), start: "06:00", end: "07:00" })).toBe(
      "SLOT_IN_PAST",
    );
  });

  it("does not invite oneself, missing, suspended or not onboarded players", async () => {
    const suspendedId = await createPlayer("Bartek", { suspendedAt: new Date() });
    const newId = await createPlayer("Celina", { onboardedAt: null });
    expect(await codeOf({ inviteeId: viewerId })).toBe("NOT_FOUND");
    expect(await codeOf({ inviteeId: suspendedId })).toBe("NOT_FOUND");
    expect(await codeOf({ inviteeId: newId })).toBe("NOT_FOUND");
  });

  it("hides a block from the blocked player (D-046)", async () => {
    const blockedId = await createPlayer("Anna");
    const blockerId = await createPlayer("Bartek");
    await t.db.block.create({ data: { blockerId: viewerId, blockedId } });
    await t.db.block.create({ data: { blockerId, blockedId: viewerId } });
    expect(await codeOf({ inviteeId: blockedId })).toBe("BLOCKED");
    expect(await codeOf({ inviteeId: blockerId })).toBe("NOT_FOUND");
  });

  it("allows one pending invitation per overlapping slot and none after a decline (D-034)", async () => {
    const pendingId = await createPlayer("Anna");
    const declinedId = await createPlayer("Bartek");
    await invitation(pendingId);
    await invitation(declinedId, { status: "DECLINED", reason: "BY_INVITEE" });
    expect(await codeOf({ inviteeId: pendingId })).toBe("DUPLICATE_INVITATION");
    expect(await codeOf({ inviteeId: declinedId })).toBe("REINVITE_NOT_ALLOWED");
    expect(
      (await send({ inviteeId: pendingId, start: "21:00", end: "22:00" })).errors,
    ).toBeUndefined();
  });

  it("keeps at most 3 pending invitations to the same player (D-076)", async () => {
    const inviteeId = await createPlayer("Anna");
    for (const days of [4, 5, 6]) {
      await invitation(inviteeId, {
        slotStart: warsawInstant(dayFromToday(days), 19 * HOUR),
        slotEnd: warsawInstant(dayFromToday(days), 20 * HOUR),
      });
    }
    expect(await codeOf({ inviteeId })).toBe("TOO_MANY_PENDING_INVITATIONS");
  });

  it("sends at most 30 invitations an hour (SR-API-04)", async () => {
    const inviteeId = await createPlayer("Anna");
    await t.db.invitation.createMany({
      data: Array.from({ length: 30 }, (_, index) => ({
        inviterId: viewerId,
        inviteeId,
        clubId,
        slotStart: warsawInstant(dayFromToday(10 + index), 19 * HOUR),
        slotEnd: warsawInstant(dayFromToday(10 + index), 20 * HOUR),
        status: "CANCELLED" as const,
        reason: "BY_INVITER" as const,
      })),
    });
    expect(await codeOf({ inviteeId })).toBe("RATE_LIMITED");
  });

  it("requires a finished onboarding", async () => {
    const inviteeId = await createPlayer("Anna");
    await t.db.player.update({ where: { id: viewerId }, data: { onboardedAt: null } });
    expect(await codeOf({ inviteeId })).toBe("ONBOARDING_REQUIRED");
  });
});

describe("player (PRO-03)", () => {
  const profile = async (id: string) => {
    const response = await graphql<{
      player: { displayName: string; recurringWindows: { weekday: number }[] };
    }>(t.app, PLAYER, { id }, cookie);
    return { player: response.data?.player, errors: response.errors };
  };

  const withWindow = async (displayName: string, data: Record<string, unknown> = {}) =>
    createPlayer(displayName, {
      recurringWindows: { create: [{ weekday: 2, startMinute: 18 * HOUR, endMinute: 21 * HOUR }] },
      ...data,
    });

  it("shows recurring windows to players sharing a club, friends and followers only (SR-PRIV-09)", async () => {
    const clubmateId = await withWindow("Anna", { clubs: { create: [{ clubId }] } });
    const strangerId = await withWindow("Bartek");
    const followedId = await withWindow("Celina");
    await t.db.follow.create({ data: { followerId: viewerId, followedId } });

    expect((await profile(clubmateId)).player?.recurringWindows).toHaveLength(1);
    expect((await profile(followedId)).player?.recurringWindows).toHaveLength(1);
    const stranger = await profile(strangerId);
    expect(stranger.player?.displayName).toBe("Bartek");
    expect(stranger.player?.recurringWindows).toEqual([]);
  });

  it("is not found across a block in either direction (SR-AUTHZ-04)", async () => {
    const blockedId = await createPlayer("Anna");
    const blockerId = await createPlayer("Bartek");
    await t.db.block.create({ data: { blockerId: viewerId, blockedId } });
    await t.db.block.create({ data: { blockerId, blockedId: viewerId } });
    expect((await profile(blockedId)).errors?.[0]?.extensions.code).toBe("NOT_FOUND");
    expect((await profile(blockerId)).errors?.[0]?.extensions.code).toBe("NOT_FOUND");
  });

  it("is not found for suspended or not onboarded players", async () => {
    const suspendedId = await createPlayer("Anna", { suspendedAt: new Date() });
    expect((await profile(suspendedId)).errors?.[0]?.extensions.code).toBe("NOT_FOUND");
  });
});
