import type { AvailablePlayersInput } from "@pogramy/validation";

import type { Db } from "../db.js";
import { DomainError } from "../graphql/errors.js";
import { warsawInstant, warsawNow } from "../time.js";
import { coveringInterval } from "./coverage.js";

const toDate = (date: string) => new Date(`${date}T00:00:00Z`);

const isoWeekday = (date: string) => toDate(date).getUTCDay() || 7;

const viewerContext = async (db: Db, viewerId: string) => {
  const [viewer, friendships, follows, blocks] = await Promise.all([
    db.player.findUniqueOrThrow({
      where: { id: viewerId },
      select: { onboardedAt: true, clubs: { where: { club: { active: true } } } },
    }),
    db.friendship.findMany({
      where: { OR: [{ playerAId: viewerId }, { playerBId: viewerId }] },
    }),
    db.follow.findMany({ where: { followerId: viewerId } }),
    db.block.findMany({ where: { OR: [{ blockerId: viewerId }, { blockedId: viewerId }] } }),
  ]);
  if (!viewer.onboardedAt) {
    throw new DomainError("ONBOARDING_REQUIRED");
  }
  return {
    clubIds: viewer.clubs.map((club) => club.clubId),
    friendIds: new Set(
      friendships.map((f) => (f.playerAId === viewerId ? f.playerBId : f.playerAId)),
    ),
    followedIds: new Set(follows.map((follow) => follow.followedId)),
    blockedIds: blocks.map((block) =>
      block.blockerId === viewerId ? block.blockedId : block.blockerId,
    ),
  };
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

const relationRank = (playerId: string, friendIds: Set<string>, followedIds: Set<string>) => {
  if (friendIds.has(playerId)) {
    return 0;
  }
  return followedIds.has(playerId) ? 1 : 2;
};

// GAME-01: D-001, D-012, D-020, D-026, D-036, D-071
export const availablePlayers = async (db: Db, viewerId: string, input: AvailablePlayersInput) => {
  const now = warsawNow();
  if (input.date === now.date && input.start <= now.minute) {
    throw new DomainError("SLOT_IN_PAST");
  }
  const viewer = await viewerContext(db, viewerId);
  const clubIds = searchedClubIds(viewer.clubIds, input.clubIds);
  const date = toDate(input.date);
  const weekday = isoWeekday(input.date);

  const candidates = await db.player.findMany({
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

  const slot = { start: input.start, end: input.end };
  const free = candidates.flatMap(({ recurringWindows, oneOffWindows, ...player }) => {
    const windows = [...recurringWindows, ...oneOffWindows].map((window) => ({
      start: window.startMinute,
      end: window.endMinute,
    }));
    const interval = coveringInterval(windows, slot);
    return interval ? [{ player, freeFrom: interval.start, freeTo: interval.end }] : [];
  });
  if (free.length === 0) {
    return [];
  }

  const busy = await unavailableIds(
    db,
    viewerId,
    free.map(({ player }) => player.id),
    warsawInstant(input.date, input.start),
    warsawInstant(input.date, input.end),
  );
  return free
    .filter(({ player }) => !busy.has(player.id))
    .sort(
      (a, b) =>
        relationRank(a.player.id, viewer.friendIds, viewer.followedIds) -
          relationRank(b.player.id, viewer.friendIds, viewer.followedIds) ||
        a.player.displayName.localeCompare(b.player.displayName, "pl"),
    );
};
