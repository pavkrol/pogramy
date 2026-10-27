import type { AvailablePlayersInput, ClubPlayersInput } from "@pogramy/validation";

import type { Interval } from "../availability/merge.js";
import type { Db } from "../db.js";
import type { Player } from "../generated/prisma/client.js";
import { DomainError } from "../graphql/errors.js";
import type { ViewerRelations } from "../players/relationships.js";
import { warsawInstant, warsawNow } from "../time.js";
import { coveringInterval, mergeIntervals, subtractIntervals } from "./coverage.js";

const toDate = (date: string) => new Date(`${date}T00:00:00Z`);

const isoWeekday = (date: string) => toDate(date).getUTCDay() || 7;

const viewerContext = async (db: Db, viewerId: string, relations: ViewerRelations) => {
  const viewer = await db.player.findUniqueOrThrow({
    where: { id: viewerId },
    select: { onboardedAt: true, clubs: { where: { club: { active: true } } } },
  });
  if (!viewer.onboardedAt) {
    throw new DomainError("ONBOARDING_REQUIRED");
  }
  return { clubIds: viewer.clubs.map((club) => club.clubId), ...relations };
};

// D-071: a search may narrow the viewer's clubs, never reach beyond them.
const searchedClubIds = (own: string[], requested: string[] | null | undefined) => {
  if (!requested) {
    return own;
  }
  if (requested.some((clubId) => !own.includes(clubId))) {
    throw new DomainError("VALIDATION_FAILED", "Invalid input", {
      fields: [{ path: "clubIds", message: "Wybierz jeden ze swoich klubów" }],
    });
  }
  return requested;
};

// D-016, D-034: busy with an arranged game, or already declined this viewer for an overlapping slot.
const unavailableIds = async (
  db: Db,
  viewerId: string,
  candidateIds: string[],
  start: Date,
  end: Date,
) => {
  const overlapping = { slotStart: { lt: end }, slotEnd: { gt: start } };
  const invitations = await db.invitation.findMany({
    where: {
      ...overlapping,
      OR: [
        {
          status: "ACCEPTED",
          OR: [{ inviteeId: { in: candidateIds } }, { inviterId: { in: candidateIds } }],
        },
        {
          status: "DECLINED",
          reason: "BY_INVITEE",
          inviterId: viewerId,
          inviteeId: { in: candidateIds },
        },
      ],
    },
    select: { inviterId: true, inviteeId: true },
  });
  return new Set(invitations.flatMap((invitation) => [invitation.inviterId, invitation.inviteeId]));
};

// D-075: the viewer's pending invitations that overlap the search, shown on the card.
const pendingInviteeIds = async (
  db: Db,
  viewerId: string,
  playerIds: string[],
  start: Date,
  end: Date,
) => {
  const invitations = await db.invitation.findMany({
    where: {
      inviterId: viewerId,
      inviteeId: { in: playerIds },
      status: "PENDING",
      // D-078: an invitation whose slot has started no longer waits for an answer.
      slotStart: { lt: end, gt: new Date() },
      slotEnd: { gt: start },
    },
    select: { inviteeId: true },
  });
  return new Set(invitations.map((invitation) => invitation.inviteeId));
};

const relationRank = (playerId: string, friendIds: Set<string>, followedIds: Set<string>) => {
  if (friendIds.has(playerId)) {
    return 0;
  }
  return followedIds.has(playerId) ? 1 : 2;
};

const byRelationAndName =
  (friendIds: Set<string>, followedIds: Set<string>) =>
  (a: { player: Player }, b: { player: Player }) =>
    relationRank(a.player.id, friendIds, followedIds) -
      relationRank(b.player.id, friendIds, followedIds) ||
    a.player.displayName.localeCompare(b.player.displayName, "pl");

interface Candidate {
  player: Player;
  windows: Interval[];
}

const slotEntries = async (
  db: Db,
  viewerId: string,
  date: string,
  slot: Interval,
  candidates: Candidate[],
) => {
  const free = candidates.flatMap(({ player, windows }) => {
    const interval = coveringInterval(windows, slot);
    return interval ? [{ player, free: [interval] }] : [];
  });
  if (free.length === 0) {
    return [];
  }
  const busy = await unavailableIds(
    db,
    viewerId,
    free.map(({ player }) => player.id),
    warsawInstant(date, slot.start),
    warsawInstant(date, slot.end),
  );
  return free.filter(({ player }) => !busy.has(player.id));
};

const DAY_MINUTES = 24 * 60;

// Minutes from midnight of `date` in Warsaw, clamped to that day.
const minuteOnDay = (instant: Date, date: string) => {
  const local = warsawNow(instant);
  if (local.date < date) {
    return 0;
  }
  return local.date > date ? DAY_MINUTES : local.minute;
};

// D-071: the whole day shows every free interval, without arranged games and time already past.
const dayEntries = async (db: Db, date: string, candidates: Candidate[]) => {
  const games = await db.invitation.findMany({
    where: {
      status: "ACCEPTED",
      slotStart: { lt: warsawInstant(date, DAY_MINUTES) },
      slotEnd: { gt: warsawInstant(date, 0) },
      OR: [
        { inviteeId: { in: candidates.map(({ player }) => player.id) } },
        { inviterId: { in: candidates.map(({ player }) => player.id) } },
      ],
    },
    select: { inviterId: true, inviteeId: true, slotStart: true, slotEnd: true },
  });
  const now = warsawNow();
  const past = date === now.date ? [{ start: 0, end: now.minute }] : [];
  return candidates.flatMap(({ player, windows }) => {
    const busy = games
      .filter((game) => game.inviterId === player.id || game.inviteeId === player.id)
      .map((game) => ({
        start: minuteOnDay(game.slotStart, date),
        end: minuteOnDay(game.slotEnd, date),
      }));
    const free = subtractIntervals(windows, [...busy, ...past]);
    return free.length > 0 ? [{ player, free }] : [];
  });
};

const slotOf = ({ start, end }: AvailablePlayersInput): Interval | undefined =>
  start !== null && start !== undefined && end !== null && end !== undefined
    ? { start, end }
    : undefined;

// GAME-01: D-001, D-012, D-020, D-026, D-036, D-071
export const availablePlayers = async (
  db: Db,
  viewerId: string,
  relations: ViewerRelations,
  input: AvailablePlayersInput,
) => {
  const slot = slotOf(input);
  const now = warsawNow();
  if (slot && input.date === now.date && slot.start <= now.minute) {
    throw new DomainError("SLOT_IN_PAST");
  }
  const viewer = await viewerContext(db, viewerId, relations);
  const clubIds = searchedClubIds(viewer.clubIds, input.clubIds);
  const date = toDate(input.date);
  const weekday = isoWeekday(input.date);

  const found = await db.player.findMany({
    where: {
      id: { notIn: [viewerId, ...viewer.blockedIds] },
      onboardedAt: { not: null },
      suspendedAt: null,
      deletedAt: null,
      OR: [{ availabilityPausedUntil: null }, { availabilityPausedUntil: { lt: date } }],
      AND: [
        {
          OR: [
            { clubs: { some: { clubId: { in: clubIds } } } },
            // D-071: chosen clubs narrow friends and followed players too.
            ...(input.clubIds
              ? []
              : [{ id: { in: [...viewer.friendIds, ...viewer.followedIds] } }]),
          ],
        },
        {
          OR: [{ recurringWindows: { some: { weekday } } }, { oneOffWindows: { some: { date } } }],
        },
      ],
    },
    include: {
      recurringWindows: { where: { weekday } },
      oneOffWindows: { where: { date } },
    },
  });
  const candidates = found.map(({ recurringWindows, oneOffWindows, ...player }) => ({
    player,
    windows: mergeIntervals(
      [...recurringWindows, ...oneOffWindows].map((window) => ({
        start: window.startMinute,
        end: window.endMinute,
      })),
    ),
  }));

  const entries = slot
    ? await slotEntries(db, viewerId, input.date, slot, candidates)
    : await dayEntries(db, input.date, candidates);
  const invited = await pendingInviteeIds(
    db,
    viewerId,
    entries.map(({ player }) => player.id),
    warsawInstant(input.date, slot?.start ?? 0),
    warsawInstant(input.date, slot?.end ?? DAY_MINUTES),
  );
  return entries
    .map((entry) => ({ ...entry, hasPendingInvitation: invited.has(entry.player.id) }))
    .sort(byRelationAndName(viewer.friendIds, viewer.followedIds));
};

// GAME-02: D-012, D-020, D-025, D-026, D-070, D-073
export const clubPlayers = async (
  db: Db,
  viewerId: string,
  relations: ViewerRelations,
  input: ClubPlayersInput,
) => {
  const viewer = await viewerContext(db, viewerId, relations);
  const clubIds = searchedClubIds(viewer.clubIds, input.clubIds);

  const found = await db.player.findMany({
    where: {
      id: { notIn: [viewerId, ...viewer.blockedIds] },
      onboardedAt: { not: null },
      suspendedAt: null,
      deletedAt: null,
      OR: [
        { clubs: { some: { clubId: { in: clubIds } } } },
        ...(input.clubIds ? [] : [{ id: { in: [...viewer.friendIds, ...viewer.followedIds] } }]),
      ],
    },
    include: { recurringWindows: { orderBy: [{ weekday: "asc" }, { startMinute: "asc" }] } },
  });
  const entries = found.map(({ recurringWindows, ...player }) => ({
    player,
    recurringWindows: recurringWindows.map((window) => ({
      weekday: window.weekday,
      start: window.startMinute,
      end: window.endMinute,
    })),
  }));
  const byRelation = byRelationAndName(viewer.friendIds, viewer.followedIds);
  // Players without recurring windows go last (D-073).
  return entries.sort(
    (a, b) =>
      Number(a.recurringWindows.length === 0) - Number(b.recurringWindows.length === 0) ||
      byRelation(a, b),
  );
};
