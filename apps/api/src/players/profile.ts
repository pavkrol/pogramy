import type { Db } from "../db.js";
import { DomainError } from "../graphql/errors.js";
import type { ViewerRelations } from "./relationships.js";

// PRO-03: the public profile of an active player; never for a player who blocked the viewer (D-046, D-086, SR-AUTHZ-04).
export const playerProfile = async (
  db: Db,
  viewerId: string,
  relations: ViewerRelations,
  playerId: string,
) => {
  const [viewer, player] = await Promise.all([
    db.player.findUniqueOrThrow({ where: { id: viewerId }, select: { onboardedAt: true } }),
    db.player.findFirst({
      where: {
        id: playerId,
        isDemo: relations.isDemo,
        onboardedAt: { not: null },
        suspendedAt: null,
        deletedAt: null,
      },
    }),
  ]);
  if (!viewer.onboardedAt) {
    throw new DomainError("ONBOARDING_REQUIRED");
  }
  const isBlockedByThem =
    relations.blockedIds.includes(playerId) && !relations.blockedByMeIds.has(playerId);
  if (!player || isBlockedByThem) {
    throw new DomainError("NOT_FOUND");
  }
  return player;
};

// D-070, SR-PRIV-09: recurring windows only for a shared club, a friend or a followed player.
export const visibleRecurringWindows = async (
  db: Db,
  viewerId: string,
  relations: ViewerRelations,
  playerIds: readonly string[],
) => {
  const [memberships, windows] = await Promise.all([
    db.playerClub.findMany({
      where: { playerId: { in: [viewerId, ...playerIds] }, club: { active: true } },
      select: { playerId: true, clubId: true },
    }),
    db.recurringWindow.findMany({
      where: { playerId: { in: [...playerIds] } },
      orderBy: [{ weekday: "asc" }, { startMinute: "asc" }],
    }),
  ]);
  const viewerClubIds = new Set(
    memberships.filter((row) => row.playerId === viewerId).map((row) => row.clubId),
  );
  const canSee = (playerId: string) =>
    playerId === viewerId ||
    relations.friendIds.has(playerId) ||
    relations.followedIds.has(playerId) ||
    memberships.some((row) => row.playerId === playerId && viewerClubIds.has(row.clubId));
  return playerIds.map((playerId) =>
    canSee(playerId)
      ? windows
          .filter((window) => window.playerId === playerId)
          .map((window) => ({
            weekday: window.weekday,
            start: window.startMinute,
            end: window.endMinute,
          }))
      : [],
  );
};
