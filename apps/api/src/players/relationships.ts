import type { Db } from "../db.js";
import type { Relationship } from "../graphql/generated/resolvers-types.js";

export interface ViewerRelations {
  // D-106: the viewer's world; players of the other one are never shown.
  isDemo: boolean;
  friendIds: Set<string>;
  followedIds: Set<string>;
  blockedIds: string[];
  // Only the players the viewer blocked (D-086).
  blockedByMeIds: Set<string>;
}

// Read once per request and shared by the searches and the Player field loaders.
export const viewerRelations = async (db: Db, viewerId: string): Promise<ViewerRelations> => {
  const [viewer, friendships, follows, blocks] = await Promise.all([
    db.player.findUnique({ where: { id: viewerId }, select: { isDemo: true } }),
    db.friendship.findMany({ where: { OR: [{ playerAId: viewerId }, { playerBId: viewerId }] } }),
    db.follow.findMany({ where: { followerId: viewerId } }),
    db.block.findMany({ where: { OR: [{ blockerId: viewerId }, { blockedId: viewerId }] } }),
  ]);
  return {
    isDemo: viewer?.isDemo ?? false,
    friendIds: new Set(
      friendships.map((f) => (f.playerAId === viewerId ? f.playerBId : f.playerAId)),
    ),
    followedIds: new Set(follows.map((follow) => follow.followedId)),
    blockedIds: blocks.map((block) =>
      block.blockerId === viewerId ? block.blockedId : block.blockerId,
    ),
    blockedByMeIds: new Set(
      blocks.filter((block) => block.blockerId === viewerId).map((block) => block.blockedId),
    ),
  };
};

// One query for a whole list of players, in the order of `playerIds`.
// Null for the viewer's own profile (schema.graphql, Player.relationship).
export const relationshipsOf = async (
  db: Db,
  viewerId: string,
  relations: ViewerRelations,
  playerIds: readonly string[],
): Promise<(Relationship | null)[]> => {
  const ids = [...playerIds];
  const requests = await db.friendRequest.findMany({
    where: {
      status: "PENDING",
      OR: [
        { senderId: viewerId, receiverId: { in: ids } },
        { receiverId: viewerId, senderId: { in: ids } },
      ],
    },
  });
  return ids.map((playerId) => {
    if (playerId === viewerId) {
      return null;
    }
    if (relations.friendIds.has(playerId)) {
      return "FRIEND";
    }
    const request = requests.find((r) => r.senderId === playerId || r.receiverId === playerId);
    if (!request) {
      return "NONE";
    }
    return request.senderId === viewerId ? "FRIEND_REQUEST_SENT" : "FRIEND_REQUEST_RECEIVED";
  });
};
