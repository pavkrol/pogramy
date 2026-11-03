import { warsawDate } from "@pogramy/validation";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import {
  graphql,
  resetDatabase,
  signInCookie,
  startApp,
  type TestApp,
} from "../../test/harness.js";
import { warsawInstant, warsawNow } from "../time.js";
import { expireInvitations } from "./service.js";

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

  it("does not count an invitation whose slot has started as a duplicate (D-078)", async () => {
    const annaId = await createPlayer("Anna");
    await invitation(annaId, { slotEnd: warsawInstant(DATE, 20 * HOUR + 30) });
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(warsawInstant(DATE, 19 * HOUR + 30));
      expect(
        (await send({ inviteeId: annaId, start: "20:00", end: "21:00" })).errors,
      ).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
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

  it("is not found for a player who blocked the viewer, but stays for the blocker (SR-AUTHZ-04, D-086)", async () => {
    const blockedId = await createPlayer("Anna");
    const blockerId = await createPlayer("Bartek");
    await t.db.block.create({ data: { blockerId: viewerId, blockedId } });
    await t.db.block.create({ data: { blockerId, blockedId: viewerId } });
    expect((await profile(blockedId)).player?.displayName).toBe("Anna");
    expect((await profile(blockerId)).errors?.[0]?.extensions.code).toBe("NOT_FOUND");
  });

  it("is not found for suspended or not onboarded players", async () => {
    const suspendedId = await createPlayer("Anna", { suspendedAt: new Date() });
    expect((await profile(suspendedId)).errors?.[0]?.extensions.code).toBe("NOT_FOUND");
  });
});

const LIST = `query ($box: InvitationBox, $status: [InvitationStatus!], $from: Date, $to: Date) {
  invitations(box: $box, status: $status, from: $from, to: $to) {
    id status isNew inviter { displayName } invitee { displayName } club { name }
  }
}`;

interface ListedInvitation {
  id: string;
  status: string;
  isNew: boolean;
  inviter: { displayName: string };
  invitee: { displayName: string };
  club: { name: string };
}

const list = async (variables: Record<string, unknown> = {}) =>
  (await graphql<{ invitations: ListedInvitation[] }>(t.app, LIST, variables, cookie)).data
    ?.invitations ?? [];

const respond = async (mutation: "acceptInvitation" | "declineInvitation", id: string) => {
  const response = await graphql<Record<string, { status: string }>>(
    t.app,
    `mutation ($id: ID!) { ${mutation}(id: $id) { status } }`,
    { id },
    cookie,
  );
  return { status: response.data?.[mutation]?.status, code: response.errors?.[0]?.extensions.code };
};

// An invitation to the viewer from another player.
const received = (inviterId: string, data: Record<string, unknown> = {}) =>
  t.db.invitation.create({
    data: {
      inviterId,
      inviteeId: viewerId,
      clubId,
      slotStart: warsawInstant(DATE, 19 * HOUR),
      slotEnd: warsawInstant(DATE, 20 * HOUR + 30),
      ...data,
    },
  });

describe("invitations (GAME-04, D-078)", () => {
  it("lists both directions, earliest first, with the parties and the club", async () => {
    const annaId = await createPlayer("Anna");
    const bartekId = await createPlayer("Bartek");
    await received(annaId, {
      slotStart: warsawInstant(DATE, 9 * HOUR),
      slotEnd: warsawInstant(DATE, 10 * HOUR),
    });
    await invitation(bartekId);

    const all = await list();
    expect(all.map((entry) => [entry.inviter.displayName, entry.invitee.displayName])).toEqual([
      ["Anna", expect.any(String)],
      [expect.any(String), "Bartek"],
    ]);
    expect(all[0]?.club.name).toBe("Kortownia");
    expect(await list({ box: "RECEIVED" })).toHaveLength(1);
    expect(await list({ box: "SENT" })).toHaveLength(1);
  });

  it("leaves out pending invitations whose slot has started, and others' invitations", async () => {
    const annaId = await createPlayer("Anna");
    const bartekId = await createPlayer("Bartek");
    await received(annaId, {
      slotStart: new Date(Date.now() - HOUR * 60_000),
      slotEnd: new Date(Date.now() + HOUR * 60_000),
    });
    await t.db.invitation.create({
      data: {
        inviterId: annaId,
        inviteeId: bartekId,
        clubId,
        slotStart: warsawInstant(DATE, 19 * HOUR),
        slotEnd: warsawInstant(DATE, 20 * HOUR),
      },
    });
    expect(await list()).toEqual([]);
  });

  it("limits the list to a range of days", async () => {
    const annaId = await createPlayer("Anna");
    await received(annaId);
    expect(await list({ from: DATE, to: DATE })).toHaveLength(1);
    expect(await list({ from: dayFromToday(4), to: dayFromToday(10) })).toHaveLength(0);
  });
});

describe("acceptInvitation and declineInvitation (GAME-04, GAME-05)", () => {
  it("accepts and declines the viewer's overlapping pending invitations as slot taken (D-027)", async () => {
    const annaId = await createPlayer("Anna");
    const bartekId = await createPlayer("Bartek");
    const accepted = await received(annaId);
    const overlapping = await received(bartekId, {
      slotStart: warsawInstant(DATE, 20 * HOUR),
      slotEnd: warsawInstant(DATE, 21 * HOUR),
    });

    expect(await respond("acceptInvitation", accepted.id)).toEqual({
      status: "ACCEPTED",
      code: undefined,
    });
    const other = await t.db.invitation.findUniqueOrThrow({ where: { id: overlapping.id } });
    expect([other.status, other.reason]).toEqual(["DECLINED", "SLOT_TAKEN"]);
  });

  it("refuses a second game at the same time (SLOT_TAKEN)", async () => {
    const annaId = await createPlayer("Anna");
    const bartekId = await createPlayer("Bartek");
    await received(annaId, { status: "ACCEPTED" });
    const pending = await t.db.invitation.create({
      data: {
        inviterId: bartekId,
        inviteeId: viewerId,
        clubId,
        slotStart: warsawInstant(DATE, 19 * HOUR + 30),
        slotEnd: warsawInstant(DATE, 21 * HOUR),
      },
    });
    expect((await respond("acceptInvitation", pending.id)).code).toBe("SLOT_TAKEN");
  });

  it("declines as the invitee's own answer", async () => {
    const annaId = await createPlayer("Anna");
    const pending = await received(annaId);
    expect((await respond("declineInvitation", pending.id)).status).toBe("DECLINED");
    const declined = await t.db.invitation.findUniqueOrThrow({ where: { id: pending.id } });
    expect(declined.reason).toBe("BY_INVITEE");
    expect((await respond("acceptInvitation", pending.id)).code).toBe("INVALID_STATE");
  });

  it("does not let the inviter or a stranger answer (SR-AUTHZ-03)", async () => {
    const annaId = await createPlayer("Anna");
    const sent = await invitation(annaId);
    expect((await respond("acceptInvitation", sent.id)).code).toBe("NOT_FOUND");
    expect((await respond("declineInvitation", sent.id)).code).toBe("NOT_FOUND");
  });

  it("does not accept after the slot has started", async () => {
    const annaId = await createPlayer("Anna");
    const started = await received(annaId, {
      slotStart: new Date(Date.now() - 60_000),
      slotEnd: new Date(Date.now() + HOUR * 60_000),
    });
    expect((await respond("acceptInvitation", started.id)).code).toBe("SLOT_IN_PAST");
  });
});

describe("new invitations (D-078)", () => {
  const hasNew = async () =>
    (
      await graphql<{ me: { hasNewInvitations: boolean } }>(
        t.app,
        "{ me { hasNewInvitations } }",
        {},
        cookie,
      )
    ).data?.me.hasNewInvitations;

  it("marks received invitations as new until the viewer sees them", async () => {
    const annaId = await createPlayer("Anna");
    const pending = await received(annaId);
    const sent = await invitation(annaId, {
      slotStart: warsawInstant(DATE, 9 * HOUR),
      slotEnd: warsawInstant(DATE, 10 * HOUR),
    });
    expect(await hasNew()).toBe(true);
    expect((await list()).map((entry) => entry.isNew)).toEqual([false, true]);

    await graphql(
      t.app,
      "mutation ($ids: [ID!]!) { markInvitationsSeen(ids: $ids) }",
      { ids: [pending.id, sent.id] },
      cookie,
    );
    expect(await hasNew()).toBe(false);
    expect((await list()).map((entry) => entry.isNew)).toEqual([false, false]);
    const untouched = await t.db.invitation.findUniqueOrThrow({ where: { id: sent.id } });
    expect(untouched.seenAt).toBeNull();
  });
});

const cancel = async (id: string, message?: string) => {
  const response = await graphql<{ cancelInvitation: { status: string; reason: string } }>(
    t.app,
    "mutation ($id: ID!, $message: String) { cancelInvitation(id: $id, message: $message) { status reason } }",
    { id, message },
    cookie,
  );
  return {
    invitation: response.data?.cancelInvitation,
    code: response.errors?.[0]?.extensions.code,
  };
};

describe("cancelInvitation (GAME-06, D-079)", () => {
  it("lets the inviter withdraw a pending invitation with a message for the invitee", async () => {
    const annaId = await createPlayer("Anna");
    const sent = await invitation(annaId, { seenAt: new Date() });
    expect((await cancel(sent.id, "  Coś mi wypadło  ")).invitation).toEqual({
      status: "CANCELLED",
      reason: "BY_INVITER",
    });
    const cancelled = await t.db.invitation.findUniqueOrThrow({ where: { id: sent.id } });
    expect([cancelled.cancellationMessage, cancelled.seenAt]).toEqual(["Coś mi wypadło", null]);
    expect(cancelled.closedAt).not.toBeNull();
  });

  it("lets either party cancel an accepted game, without a message", async () => {
    const annaId = await createPlayer("Anna");
    const asInvitee = await received(annaId, { status: "ACCEPTED" });
    const asInviter = await invitation(annaId, {
      status: "ACCEPTED",
      slotStart: warsawInstant(DATE, 9 * HOUR),
      slotEnd: warsawInstant(DATE, 10 * HOUR),
    });
    expect((await cancel(asInvitee.id)).invitation?.reason).toBe("BY_INVITEE");
    expect((await cancel(asInviter.id, "")).invitation?.reason).toBe("BY_INVITER");
    const cancelled = await t.db.invitation.findUniqueOrThrow({ where: { id: asInviter.id } });
    expect(cancelled.cancellationMessage).toBeNull();
  });

  it("does not let the invitee withdraw a pending invitation or a stranger cancel (SR-AUTHZ-03)", async () => {
    const annaId = await createPlayer("Anna");
    const bartekId = await createPlayer("Bartek");
    const pending = await received(annaId);
    const others = await t.db.invitation.create({
      data: {
        inviterId: annaId,
        inviteeId: bartekId,
        clubId,
        slotStart: warsawInstant(DATE, 19 * HOUR),
        slotEnd: warsawInstant(DATE, 20 * HOUR),
        status: "ACCEPTED",
      },
    });
    expect((await cancel(pending.id)).code).toBe("FORBIDDEN");
    expect((await cancel(others.id)).code).toBe("NOT_FOUND");
  });

  it("refuses closed invitations, started slots and long messages", async () => {
    const annaId = await createPlayer("Anna");
    const declined = await invitation(annaId, { status: "DECLINED", reason: "BY_INVITEE" });
    const started = await invitation(annaId, {
      status: "ACCEPTED",
      slotStart: new Date(Date.now() - 60_000),
      slotEnd: new Date(Date.now() + HOUR * 60_000),
    });
    const pending = await invitation(annaId, {
      slotStart: warsawInstant(DATE, 9 * HOUR),
      slotEnd: warsawInstant(DATE, 10 * HOUR),
    });
    expect((await cancel(declined.id)).code).toBe("INVALID_STATE");
    expect((await cancel(started.id)).code).toBe("SLOT_IN_PAST");
    expect((await cancel(pending.id, "x".repeat(201))).code).toBe("VALIDATION_FAILED");
  });
});

describe("completeTeam (GAME-07, D-040)", () => {
  const completeTeam = async (acceptedInvitationId: string) => {
    const response = await graphql<{ completeTeam: { id: string }[] }>(
      t.app,
      "mutation ($id: ID!) { completeTeam(acceptedInvitationId: $id) { id } }",
      { id: acceptedInvitationId },
      cookie,
    );
    return {
      ids: response.data?.completeTeam.map((entry) => entry.id),
      code: response.errors?.[0]?.extensions.code,
    };
  };

  it("cancels only the inviter's pending invitations for the same club and identical slot", async () => {
    const annaId = await createPlayer("Anna");
    const bartekId = await createPlayer("Bartek");
    const celinaId = await createPlayer("Celina");
    const darekId = await createPlayer("Darek");
    const otherClubId = (await t.db.club.create({ data: { name: "Padlownia", city: "Gdynia" } }))
      .id;
    const accepted = await invitation(annaId, { status: "ACCEPTED" });
    const sameSlot = await invitation(bartekId);
    const otherTime = await invitation(celinaId, {
      slotStart: warsawInstant(DATE, 19 * HOUR + 30),
      slotEnd: warsawInstant(DATE, 20 * HOUR + 30),
    });
    const otherClub = await invitation(darekId, { clubId: otherClubId });
    const toViewer = await received(darekId, { slotEnd: warsawInstant(DATE, 20 * HOUR) });

    expect(await completeTeam(accepted.id)).toEqual({ ids: [sameSlot.id], code: undefined });
    const statuses = await t.db.invitation.findMany({
      where: { id: { in: [accepted.id, sameSlot.id, otherTime.id, otherClub.id, toViewer.id] } },
    });
    const byId = new Map(statuses.map((entry) => [entry.id, [entry.status, entry.reason]]));
    expect(byId.get(accepted.id)).toEqual(["ACCEPTED", null]);
    expect(byId.get(sameSlot.id)).toEqual(["CANCELLED", "SLOT_FILLED"]);
    expect(byId.get(otherTime.id)).toEqual(["PENDING", null]);
    expect(byId.get(otherClub.id)).toEqual(["PENDING", null]);
    expect(byId.get(toViewer.id)).toEqual(["PENDING", null]);
  });

  it("needs the viewer's own accepted invitation before the slot", async () => {
    const annaId = await createPlayer("Anna");
    const pending = await invitation(annaId);
    const receivedGame = await received(annaId, {
      status: "ACCEPTED",
      slotStart: warsawInstant(DATE, 9 * HOUR),
      slotEnd: warsawInstant(DATE, 10 * HOUR),
    });
    const started = await invitation(annaId, {
      status: "ACCEPTED",
      slotStart: new Date(Date.now() - 60_000),
      slotEnd: new Date(Date.now() + HOUR * 60_000),
    });
    expect((await completeTeam(pending.id)).code).toBe("NO_ACCEPTED_INVITATION");
    expect((await completeTeam(receivedGame.id)).code).toBe("NOT_FOUND");
    expect((await completeTeam(started.id)).code).toBe("SLOT_IN_PAST");
  });
});

describe("schedule updates (D-079)", () => {
  const hasUpdates = async () =>
    (
      await graphql<{ me: { hasScheduleUpdates: boolean } }>(
        t.app,
        "{ me { hasScheduleUpdates } }",
        {},
        cookie,
      )
    ).data?.me.hasScheduleUpdates;

  it("shows a game accepted or cancelled by the other party as new until the viewer sees it", async () => {
    const annaId = await createPlayer("Anna");
    const bartekId = await createPlayer("Bartek");
    const accepted = await invitation(annaId, { status: "ACCEPTED" });
    const cancelled = await received(bartekId, {
      status: "CANCELLED",
      reason: "SLOT_FILLED",
      slotStart: warsawInstant(DATE, 9 * HOUR),
      slotEnd: warsawInstant(DATE, 10 * HOUR),
    });
    expect(await hasUpdates()).toBe(true);
    expect((await list()).map((entry) => entry.isNew)).toEqual([true, true]);

    await graphql(
      t.app,
      "mutation ($ids: [ID!]!) { markInvitationsSeen(ids: $ids) }",
      { ids: [accepted.id, cancelled.id] },
      cookie,
    );
    expect(await hasUpdates()).toBe(false);
    expect((await list()).map((entry) => entry.isNew)).toEqual([false, false]);
  });

  it("does not show the viewer's own changes or started slots", async () => {
    const annaId = await createPlayer("Anna");
    const sent = await invitation(annaId, { status: "ACCEPTED", seenAt: new Date() });
    await cancel(sent.id);
    await received(annaId, {
      status: "ACCEPTED",
      slotStart: new Date(Date.now() - 60_000),
      slotEnd: new Date(Date.now() + HOUR * 60_000),
    });
    expect(await hasUpdates()).toBe(false);
    const cancelled = await t.db.invitation.findUniqueOrThrow({ where: { id: sent.id } });
    await graphql(
      t.app,
      "mutation ($ids: [ID!]!) { markInvitationsSeen(ids: $ids) }",
      { ids: [cancelled.id] },
      cookie,
    );
    expect((await t.db.invitation.findUniqueOrThrow({ where: { id: sent.id } })).seenAt).toBeNull();
  });
});

describe("expireInvitations (SYS-01)", () => {
  it("expires only pending invitations whose slot has started", async () => {
    const annaId = await createPlayer("Anna");
    const started = { slotStart: new Date(Date.now() - 60_000) };
    const expiring = await invitation(annaId, started);
    const future = await invitation(annaId, {
      slotStart: warsawInstant(DATE, 9 * HOUR),
      slotEnd: warsawInstant(DATE, 10 * HOUR),
    });
    const game = await received(annaId, { ...started, status: "ACCEPTED" });

    expect(await expireInvitations(t.db)).toBe(1);
    const rows = await t.db.invitation.findMany({
      where: { id: { in: [expiring.id, future.id, game.id] } },
    });
    const byId = new Map(rows.map((row) => [row.id, row]));
    expect(byId.get(expiring.id)?.status).toBe("EXPIRED");
    expect(byId.get(expiring.id)?.closedAt).not.toBeNull();
    expect(byId.get(future.id)?.status).toBe("PENDING");
    expect(byId.get(game.id)?.status).toBe("ACCEPTED");
  });

  it("moves the invitation from the pending lists to the expired ones", async () => {
    const annaId = await createPlayer("Anna");
    await invitation(annaId, { slotStart: new Date(Date.now() - 60_000) });
    await expireInvitations(t.db);
    expect(await list({ status: ["PENDING"] })).toEqual([]);
    expect(await list({ status: ["EXPIRED"] })).toHaveLength(1);
  });
});
