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

let t: TestApp;

beforeAll(async () => {
  t = await startApp();
});

afterEach(async () => {
  t.email.sent.length = 0;
  await resetDatabase(t.db);
});

afterAll(async () => {
  await t.app.close();
});

const AVAILABLE_PLAYERS = `query ($input: AvailablePlayersInput!) {
  availablePlayers(input: $input) {
    player { displayName relationship followedByMe }
    free { start end }
  }
}`;

interface AvailablePlayersData {
  availablePlayers: {
    player: { displayName: string; relationship: string; followedByMe: boolean };
    free: { start: string; end: string }[];
  }[];
}

const dayFromToday = (days: number) => {
  const date = new Date(`${warsawDate()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

const DATE = dayFromToday(3);
const WEEKDAY = new Date(`${DATE}T00:00:00Z`).getUTCDay() || 7;
const HOUR = 60;

let cookie: string;
let viewerId: string;
let clubA: string;
let clubB: string;

const search = async (input: Record<string, unknown> = {}) => {
  const response = await graphql<AvailablePlayersData>(
    t.app,
    AVAILABLE_PLAYERS,
    { input: { date: DATE, start: "18:00", end: "19:30", ...input } },
    cookie,
  );
  return { players: response.data?.availablePlayers, errors: response.errors };
};

const names = async (input: Record<string, unknown> = {}) =>
  (await search(input)).players?.map((entry) => entry.player.displayName);

const createPlayer = async (
  displayName: string,
  clubIds: string[],
  window: { start: number; end: number } | null = { start: 17 * HOUR, end: 21 * HOUR },
  data: Record<string, unknown> = {},
) => {
  const player = await t.db.player.create({
    data: {
      email: `${displayName.toLowerCase().replaceAll(" ", ".")}@example.com`,
      displayName,
      termsAcceptedAt: new Date(),
      onboardedAt: new Date(),
      level: "C1_B3",
      preferredSide: "LEFT",
      clubs: { create: clubIds.map((clubId) => ({ clubId })) },
      ...data,
    },
  });
  if (window) {
    await t.db.recurringWindow.create({
      data: {
        playerId: player.id,
        weekday: WEEKDAY,
        startMinute: window.start,
        endMinute: window.end,
      },
    });
  }
  return player.id;
};

const invitation = (
  inviterId: string,
  inviteeId: string,
  status: "ACCEPTED" | "DECLINED",
  reason: "BY_INVITEE" | null = null,
) =>
  t.db.invitation.create({
    data: {
      inviterId,
      inviteeId,
      clubId: clubA,
      slotStart: warsawInstant(DATE, 19 * HOUR),
      slotEnd: warsawInstant(DATE, 20 * HOUR + 30),
      status,
      reason,
    },
  });

beforeEach(async () => {
  clubA = (await t.db.club.create({ data: { name: "Kortownia", city: "Gdynia" } })).id;
  clubB = (await t.db.club.create({ data: { name: "Zatoka Padla", city: "Gdynia" } })).id;
  cookie = await signInCookie(t, "viewer@example.com");
  const viewer = await t.db.player.update({
    where: { email: "viewer@example.com" },
    data: { onboardedAt: new Date(), clubs: { create: [{ clubId: clubA }] } },
  });
  viewerId = viewer.id;
});

describe("availablePlayers (GAME-01)", () => {
  it("lists club players free for the whole slot, with their free time that day", async () => {
    await createPlayer("Anna", [clubA]);
    await createPlayer("Bartek", [clubA], { start: 18 * HOUR + 30, end: 21 * HOUR });
    await createPlayer("Celina", [clubA], null);

    const { players } = await search();
    expect(players).toEqual([
      {
        player: { displayName: "Anna", relationship: "NONE", followedByMe: false },
        free: [{ start: "17:00", end: "21:00" }],
      },
    ]);
  });

  it("joins a recurring and a one-off window of the same day", async () => {
    const playerId = await createPlayer("Anna", [clubA], { start: 17 * HOUR, end: 19 * HOUR });
    await t.db.oneOffWindow.create({
      data: {
        playerId,
        date: new Date(`${DATE}T00:00:00Z`),
        startMinute: 19 * HOUR,
        endMinute: 22 * HOUR,
      },
    });

    const { players } = await search();
    expect(players?.map((entry) => entry.free)).toEqual([[{ start: "17:00", end: "22:00" }]]);
  });

  it("searches the viewer's clubs and adds friends and followed players from any club", async () => {
    await createPlayer("Zosia", [clubA]);
    await createPlayer("Olek", [clubB]);
    const friendId = await createPlayer("Wiktor", [clubB]);
    const followedId = await createPlayer("Basia", [clubB]);
    const [playerAId, playerBId] =
      viewerId < friendId ? [viewerId, friendId] : [friendId, viewerId];
    await t.db.friendship.create({ data: { playerAId, playerBId } });
    await t.db.follow.create({ data: { followerId: viewerId, followedId } });

    const { players } = await search();
    expect(players?.map((entry) => entry.player)).toEqual([
      { displayName: "Wiktor", relationship: "FRIEND", followedByMe: false },
      { displayName: "Basia", relationship: "NONE", followedByMe: true },
      { displayName: "Zosia", relationship: "NONE", followedByMe: false },
    ]);
  });

  it("narrows the search, friends included, to chosen clubs, but only the viewer's own", async () => {
    await t.db.playerClub.create({ data: { playerId: viewerId, clubId: clubB } });
    await createPlayer("Anna", [clubA]);
    await createPlayer("Olek", [clubB]);
    const friendId = await createPlayer("Wiktor", [clubA]);
    const [playerAId, playerBId] =
      viewerId < friendId ? [viewerId, friendId] : [friendId, viewerId];
    await t.db.friendship.create({ data: { playerAId, playerBId } });
    expect(await names({ clubIds: [clubB] })).toEqual(["Olek"]);
    expect(await names({ clubIds: [clubA] })).toEqual(["Wiktor", "Anna"]);

    await t.db.playerClub.delete({
      where: { playerId_clubId: { playerId: viewerId, clubId: clubB } },
    });
    const { errors } = await search({ clubIds: [clubB] });
    expect(errors?.[0]?.extensions.code).toBe("VALIDATION_FAILED");
    expect(errors?.[0]?.extensions.fields?.[0]?.path).toBe("clubIds");
  });

  it("leaves out blocks in both directions (SR-AUTHZ-04)", async () => {
    const blockedId = await createPlayer("Anna", [clubA]);
    const blockerId = await createPlayer("Bartek", [clubA]);
    await t.db.block.create({ data: { blockerId: viewerId, blockedId } });
    await t.db.block.create({ data: { blockerId, blockedId: viewerId } });

    expect(await names()).toEqual([]);
  });

  it("leaves out paused, suspended, deleted and not onboarded players", async () => {
    await createPlayer("Anna", [clubA], undefined, {
      availabilityPausedUntil: new Date(`${DATE}T00:00:00Z`),
    });
    await createPlayer("Bartek", [clubA], undefined, { suspendedAt: new Date() });
    await createPlayer("Celina", [clubA], undefined, { deletedAt: new Date() });
    await createPlayer("Darek", [clubA], undefined, { onboardedAt: null });
    await createPlayer("Ewa", [clubA], undefined, {
      availabilityPausedUntil: new Date(`${dayFromToday(2)}T00:00:00Z`),
    });

    expect(await names()).toEqual(["Ewa"]);
  });

  it("leaves out players with an arranged game at that time, as invitee or inviter (D-016)", async () => {
    const inviteeId = await createPlayer("Anna", [clubA]);
    const inviterId = await createPlayer("Bartek", [clubA]);
    const otherId = await createPlayer("Celina", [clubB], null);
    await invitation(otherId, inviteeId, "ACCEPTED");
    await invitation(inviterId, otherId, "ACCEPTED");
    await createPlayer("Darek", [clubA]);

    expect(await names()).toEqual(["Darek"]);
  });

  it("leaves out players who declined the viewer for an overlapping slot (D-034)", async () => {
    const declinedId = await createPlayer("Anna", [clubA]);
    const otherInviterId = await createPlayer("Bartek", [clubB], null);
    const declinedOtherId = await createPlayer("Celina", [clubA]);
    await invitation(viewerId, declinedId, "DECLINED", "BY_INVITEE");
    await invitation(otherInviterId, declinedOtherId, "DECLINED", "BY_INVITEE");

    expect(await names()).toEqual(["Celina"]);
  });

  // Before 6:00 no slot of today has started yet.
  it.skipIf(warsawNow().minute < 6 * HOUR)(
    "rejects a slot that has already started today",
    async () => {
      const { errors } = await search({ date: warsawDate(), start: "06:00", end: "07:00" });
      expect(errors?.[0]?.extensions.code).toBe("SLOT_IN_PAST");
    },
  );

  it("rejects a slot shorter than an hour", async () => {
    const { errors } = await search({ start: "18:00", end: "18:30" });
    expect(errors?.[0]?.extensions.code).toBe("VALIDATION_FAILED");
  });

  it("requires a finished onboarding", async () => {
    await t.db.player.update({ where: { id: viewerId }, data: { onboardedAt: null } });
    const { errors } = await search();
    expect(errors?.[0]?.extensions.code).toBe("ONBOARDING_REQUIRED");
  });
});

describe("availablePlayers: pending invitations (D-075)", () => {
  const PENDING = `query ($input: AvailablePlayersInput!) {
    availablePlayers(input: $input) { player { displayName } hasPendingInvitation }
  }`;

  const pendingFlags = async (input: Record<string, unknown>) => {
    const response = await graphql<{
      availablePlayers: { player: { displayName: string }; hasPendingInvitation: boolean }[];
    }>(t.app, PENDING, { input: { date: DATE, ...input } }, cookie);
    return response.data?.availablePlayers.map((entry) => [
      entry.player.displayName,
      entry.hasPendingInvitation,
    ]);
  };

  it("marks players the viewer already invited for an overlapping slot or that day", async () => {
    const annaId = await createPlayer("Anna", [clubA]);
    await createPlayer("Bartek", [clubA]);
    await invitation(viewerId, annaId, "ACCEPTED");
    await t.db.invitation.updateMany({ data: { status: "PENDING" } });

    expect(await pendingFlags({ start: "19:00", end: "20:00" })).toEqual([
      ["Anna", true],
      ["Bartek", false],
    ]);
    expect(await pendingFlags({ start: "17:00", end: "18:00" })).toEqual([
      ["Anna", false],
      ["Bartek", false],
    ]);
    expect(await pendingFlags({ start: null, end: null })).toEqual([
      ["Anna", true],
      ["Bartek", false],
    ]);
  });

  it("does not mark an invitation whose slot has started (D-078)", async () => {
    const annaId = await createPlayer("Anna", [clubA]);
    await invitation(viewerId, annaId, "ACCEPTED");
    await t.db.invitation.updateMany({ data: { status: "PENDING" } });
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(warsawInstant(DATE, 19 * HOUR + 30));
      expect(await pendingFlags({ start: null, end: null })).toEqual([["Anna", false]]);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("availablePlayers for the whole day (D-071)", () => {
  const wholeDay = { start: null, end: null };

  it("lists everyone free at any time that day, with all their free intervals", async () => {
    const playerId = await createPlayer("Anna", [clubA], { start: 9 * HOUR, end: 11 * HOUR });
    await t.db.recurringWindow.create({
      data: { playerId, weekday: WEEKDAY, startMinute: 18 * HOUR, endMinute: 21 * HOUR },
    });
    await createPlayer("Bartek", [clubA], null);

    const { players } = await search(wholeDay);
    expect(players).toEqual([
      {
        player: { displayName: "Anna", relationship: "NONE", followedByMe: false },
        free: [
          { start: "09:00", end: "11:00" },
          { start: "18:00", end: "21:00" },
        ],
      },
    ]);
  });

  it("takes arranged games out of the free time", async () => {
    const inviteeId = await createPlayer("Anna", [clubA]);
    const otherId = await createPlayer("Celina", [clubB], null);
    await invitation(otherId, inviteeId, "ACCEPTED");

    const { players } = await search(wholeDay);
    expect(players?.map((entry) => entry.free)).toEqual([
      [
        { start: "17:00", end: "19:00" },
        { start: "20:30", end: "21:00" },
      ],
    ]);
  });

  it("needs both hours or neither", async () => {
    const { errors } = await search({ start: "18:00", end: null });
    expect(errors?.[0]?.extensions.code).toBe("VALIDATION_FAILED");
    expect(errors?.[0]?.extensions.fields?.[0]?.path).toBe("end");
  });
});

const CLUB_PLAYERS = `query ($input: ClubPlayersInput!) {
  clubPlayers(input: $input) {
    player { displayName relationship followedByMe clubs { name } }
    recurringWindows { weekday start end }
  }
}`;

interface ClubPlayersData {
  clubPlayers: {
    player: {
      displayName: string;
      relationship: string;
      followedByMe: boolean;
      clubs: { name: string }[];
    };
    recurringWindows: { weekday: number; start: string; end: string }[];
  }[];
}

const browse = async (input: Record<string, unknown> = {}) => {
  const response = await graphql<ClubPlayersData>(t.app, CLUB_PLAYERS, { input }, cookie);
  return { players: response.data?.clubPlayers, errors: response.errors };
};

const browsedNames = async (input: Record<string, unknown> = {}) =>
  (await browse(input)).players?.map((entry) => entry.player.displayName);

const befriend = async (playerId: string) => {
  const [playerAId, playerBId] = viewerId < playerId ? [viewerId, playerId] : [playerId, viewerId];
  await t.db.friendship.create({ data: { playerAId, playerBId } });
};

describe("clubPlayers (GAME-02)", () => {
  it("lists club players with their recurring windows only, those without windows last", async () => {
    const annaId = await createPlayer("Anna", [clubA, clubB]);
    await t.db.recurringWindow.create({
      data: { playerId: annaId, weekday: 1, startMinute: 9 * HOUR, endMinute: 12 * HOUR },
    });
    await t.db.oneOffWindow.create({
      data: {
        playerId: annaId,
        date: new Date(`${DATE}T00:00:00Z`),
        startMinute: 6 * HOUR,
        endMinute: 8 * HOUR,
      },
    });
    await createPlayer("Adam", [clubA], null);
    await createPlayer("Bartek", [clubA]);

    const { players } = await browse();
    expect(players).toEqual([
      {
        player: {
          displayName: "Anna",
          relationship: "NONE",
          followedByMe: false,
          clubs: [{ name: "Kortownia" }, { name: "Zatoka Padla" }],
        },
        recurringWindows: [
          { weekday: 1, start: "09:00", end: "12:00" },
          { weekday: WEEKDAY, start: "17:00", end: "21:00" },
        ].sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start)),
      },
      {
        player: {
          displayName: "Bartek",
          relationship: "NONE",
          followedByMe: false,
          clubs: [{ name: "Kortownia" }],
        },
        recurringWindows: [{ weekday: WEEKDAY, start: "17:00", end: "21:00" }],
      },
      {
        player: {
          displayName: "Adam",
          relationship: "NONE",
          followedByMe: false,
          clubs: [{ name: "Kortownia" }],
        },
        recurringWindows: [],
      },
    ]);
  });

  it("adds friends and followed players from any club, ahead of the rest", async () => {
    await createPlayer("Zosia", [clubA]);
    await createPlayer("Olek", [clubB]);
    await befriend(await createPlayer("Wiktor", [clubB]));
    const followedId = await createPlayer("Basia", [clubB]);
    await t.db.follow.create({ data: { followerId: viewerId, followedId } });

    expect(await browsedNames()).toEqual(["Wiktor", "Basia", "Zosia"]);
  });

  it("narrows to chosen clubs, friends included, but only the viewer's own", async () => {
    await t.db.playerClub.create({ data: { playerId: viewerId, clubId: clubB } });
    await createPlayer("Anna", [clubA]);
    await createPlayer("Olek", [clubB]);
    await befriend(await createPlayer("Wiktor", [clubA]));
    expect(await browsedNames({ clubIds: [clubB] })).toEqual(["Olek"]);
    expect(await browsedNames({ clubIds: [clubA] })).toEqual(["Wiktor", "Anna"]);

    await t.db.playerClub.delete({
      where: { playerId_clubId: { playerId: viewerId, clubId: clubB } },
    });
    const { errors } = await browse({ clubIds: [clubB] });
    expect(errors?.[0]?.extensions.code).toBe("VALIDATION_FAILED");
    expect(errors?.[0]?.extensions.fields?.[0]?.path).toBe("clubIds");
  });

  it("leaves out blocks, suspended, deleted and not onboarded players, keeps paused ones (D-026)", async () => {
    const blockedId = await createPlayer("Anna", [clubA]);
    const blockerId = await createPlayer("Bartek", [clubA]);
    await t.db.block.create({ data: { blockerId: viewerId, blockedId } });
    await t.db.block.create({ data: { blockerId, blockedId: viewerId } });
    await createPlayer("Celina", [clubA], undefined, { suspendedAt: new Date() });
    await createPlayer("Darek", [clubA], undefined, { deletedAt: new Date() });
    await createPlayer("Ewa", [clubA], undefined, { onboardedAt: null });
    await createPlayer("Filip", [clubA], undefined, {
      availabilityPausedUntil: new Date(`${DATE}T00:00:00Z`),
    });

    expect(await browsedNames()).toEqual(["Filip"]);
  });

  it("shows each player's relationship to the viewer", async () => {
    await befriend(await createPlayer("Anna", [clubA]));
    const sentId = await createPlayer("Bartek", [clubA]);
    const receivedId = await createPlayer("Celina", [clubA]);
    await t.db.friendRequest.create({ data: { senderId: viewerId, receiverId: sentId } });
    await t.db.friendRequest.create({ data: { senderId: receivedId, receiverId: viewerId } });

    const { players } = await browse();
    expect(players?.map(({ player }) => [player.displayName, player.relationship])).toEqual([
      ["Anna", "FRIEND"],
      ["Bartek", "FRIEND_REQUEST_SENT"],
      ["Celina", "FRIEND_REQUEST_RECEIVED"],
    ]);
  });

  it("requires a finished onboarding", async () => {
    await t.db.player.update({ where: { id: viewerId }, data: { onboardedAt: null } });
    const { errors } = await browse();
    expect(errors?.[0]?.extensions.code).toBe("ONBOARDING_REQUIRED");
  });
});

describe("freeTogether (D-085)", () => {
  const FREE = `query ($from: Date!, $to: Date!) {
    freeTogether(from: $from, to: $to) { date start end players }
  }`;

  const freeTogether = async (from = DATE, to = DATE) => {
    const response = await graphql<{
      freeTogether: { date: string; start: string; end: string; players: number }[];
    }>(t.app, FREE, { from, to }, cookie);
    return { rows: response.data?.freeTogether, code: response.errors?.[0]?.extensions.code };
  };

  const viewerWindow = (start: number, end: number) =>
    t.db.recurringWindow.create({
      data: { playerId: viewerId, weekday: WEEKDAY, startMinute: start, endMinute: end },
    });

  it("counts visible players free for at least an hour of the viewer's free time (SR-PRIV-12)", async () => {
    await viewerWindow(18 * HOUR, 21 * HOUR);
    await createPlayer("Anna", [clubA]);
    await createPlayer("Bartek", [clubA], { start: 20 * HOUR, end: 22 * HOUR });
    await createPlayer("Celina", [clubA], { start: 20 * HOUR + 30, end: 22 * HOUR });
    await createPlayer("Darek", [clubB]);
    const blockerId = await createPlayer("Ewa", [clubA]);
    await t.db.block.create({ data: { blockerId, blockedId: viewerId } });
    const blockedId = await createPlayer("Filip", [clubA]);
    await t.db.block.create({ data: { blockerId: viewerId, blockedId } });
    await createPlayer("Gosia", [clubA], undefined, {
      availabilityPausedUntil: new Date(`${DATE}T00:00:00Z`),
    });

    expect((await freeTogether()).rows).toEqual([
      { date: DATE, start: "18:00", end: "21:00", players: 2 },
    ]);
  });

  it("takes arranged games out of both sides", async () => {
    await viewerWindow(18 * HOUR, 21 * HOUR);
    const annaId = await createPlayer("Anna", [clubA]);
    const bartekId = await createPlayer("Bartek", [clubA]);
    await invitation(viewerId, annaId, "ACCEPTED");
    const celinaId = await createPlayer("Celina", [clubB], null);
    await t.db.invitation.create({
      data: {
        inviterId: bartekId,
        inviteeId: celinaId,
        clubId: clubA,
        slotStart: warsawInstant(DATE, 17 * HOUR + 30),
        slotEnd: warsawInstant(DATE, 19 * HOUR),
        status: "ACCEPTED",
      },
    });

    expect((await freeTogether()).rows).toEqual([
      { date: DATE, start: "18:00", end: "19:00", players: 1 },
    ]);
  });

  it("returns nothing for a day without the viewer's windows and refuses past or long ranges", async () => {
    await createPlayer("Anna", [clubA]);
    expect((await freeTogether()).rows).toEqual([]);
    expect((await freeTogether(dayFromToday(-1), DATE)).code).toBe("VALIDATION_FAILED");
    expect((await freeTogether(DATE, dayFromToday(70))).code).toBe("VALIDATION_FAILED");
  });
});
