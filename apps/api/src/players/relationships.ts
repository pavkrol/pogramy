import type { Db } from "../db.js";
import type { Relationship } from "../graphql/generated/resolvers-types.js";

// Null for the viewer's own profile (schema.graphql, Player.relationship).
export const relationshipOf = async (
  db: Db,
  viewerId: string,
  playerId: string,
): Promise<Relationship | null> => {
  if (viewerId === playerId) {
    return null;
  }
  // Friendships are stored once, with the smaller id first.
  const [playerAId, playerBId] = viewerId < playerId ? [viewerId, playerId] : [playerId, viewerId];
  const [friendship, request] = await Promise.all([
    db.friendship.findUnique({
      where: { playerAId_playerBId: { playerAId, playerBId } },
    }),
    db.friendRequest.findFirst({
      where: {
        status: "PENDING",
        OR: [
          { senderId: viewerId, receiverId: playerId },
          { senderId: playerId, receiverId: viewerId },
        ],
      },
    }),
  ]);
  if (friendship) {
    return "FRIEND";
  }
  if (!request) {
    return "NONE";
  }
  return request.senderId === viewerId ? "FRIEND_REQUEST_SENT" : "FRIEND_REQUEST_RECEIVED";
};

export const isFollowedBy = async (db: Db, viewerId: string, playerId: string) =>
  (await db.follow.count({ where: { followerId: viewerId, followedId: playerId } })) > 0;
