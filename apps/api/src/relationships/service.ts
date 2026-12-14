import type { Db } from "../db.js";
import type { FriendRequest, Prisma } from "../generated/prisma/client.js";
import { DomainError } from "../graphql/errors.js";
import { notify } from "../notifications/service.js";
import { isDemoPlayer } from "../players/world.js";

type Tx = Prisma.TransactionClient;

const ACTIVE = { onboardedAt: { not: null }, suspendedAt: null, deletedAt: null };

// Friendships are stored once per pair, the lower id first (friendships_order_check).
const pairOf = (x: string, y: string) =>
  x < y ? { playerAId: x, playerBId: y } : { playerAId: y, playerBId: x };

const betweenPair = (x: string, y: string) => [
  { senderId: x, receiverId: y },
  { senderId: y, receiverId: x },
];

// Both rows locked in one order: two requests between the same pair run one after another.
const lockPair = async (tx: Tx, viewerId: string, playerId: string) => {
  await tx.$queryRaw`
    SELECT id FROM players WHERE id IN (${viewerId}::uuid, ${playerId}::uuid) ORDER BY id FOR UPDATE`;
  const viewer = await tx.player.findUniqueOrThrow({ where: { id: viewerId } });
  if (!viewer.onboardedAt) {
    throw new DomainError("ONBOARDING_REQUIRED");
  }
};

// SR-AUTHZ-04: an active player other than the viewer, with no block either way.
const reachablePlayer = async (tx: Tx, viewerId: string, playerId: string) => {
  const [player, block] = await Promise.all([
    tx.player.findFirst({
      where: { id: playerId, isDemo: await isDemoPlayer(tx, viewerId), ...ACTIVE },
    }),
    tx.block.findFirst({
      where: {
        OR: [
          { blockerId: viewerId, blockedId: playerId },
          { blockerId: playerId, blockedId: viewerId },
        ],
      },
    }),
  ]);
  if (!player || player.id === viewerId || block) {
    throw new DomainError("NOT_FOUND");
  }
  return player;
};

const areFriends = async (tx: Tx, x: string, y: string) =>
  (await tx.friendship.count({ where: pairOf(x, y) })) > 0;

// D-101: a friendship replaces following in both directions.
const becomeFriends = async (tx: Tx, request: FriendRequest) => {
  const { senderId, receiverId } = request;
  await tx.friendship.createMany({ data: [pairOf(senderId, receiverId)], skipDuplicates: true });
  await tx.follow.deleteMany({
    where: {
      OR: [
        { followerId: senderId, followedId: receiverId },
        { followerId: receiverId, followedId: senderId },
      ],
    },
  });
  await notify(tx, [
    {
      event: "FRIEND_REQUEST_ACCEPTED",
      recipientId: senderId,
      actorId: receiverId,
      round: request.id,
    },
  ]);
  return tx.friendRequest.update({
    where: { id: request.id },
    data: { status: "ACCEPTED", respondedAt: new Date() },
  });
};

// REL-01: a request the other player already sent is accepted instead (D-101).
export const sendFriendRequest = (db: Db, viewerId: string, playerId: string) =>
  db.$transaction(async (tx) => {
    await lockPair(tx, viewerId, playerId);
    await reachablePlayer(tx, viewerId, playerId);
    if (await areFriends(tx, viewerId, playerId)) {
      throw new DomainError("INVALID_STATE", "Already friends");
    }
    const pending = await tx.friendRequest.findFirst({
      where: { status: "PENDING", OR: betweenPair(viewerId, playerId) },
    });
    if (pending?.senderId === viewerId) {
      return pending;
    }
    if (pending) {
      return becomeFriends(tx, pending);
    }
    const request = await tx.friendRequest.create({
      data: { senderId: viewerId, receiverId: playerId },
    });
    await notify(tx, [
      {
        event: "FRIEND_REQUEST_RECEIVED",
        recipientId: playerId,
        actorId: viewerId,
        round: request.id,
      },
    ]);
    return request;
  });

const pendingRequest = async (tx: Tx, id: string, isMine: (request: FriendRequest) => boolean) => {
  const request = await tx.friendRequest.findUnique({ where: { id } });
  if (!request || request.status !== "PENDING" || !isMine(request)) {
    throw new DomainError("NOT_FOUND");
  }
  return request;
};

// REL-02
export const respondToFriendRequest = (db: Db, viewerId: string, id: string, accept: boolean) =>
  db.$transaction(async (tx) => {
    const found = await pendingRequest(tx, id, (request) => request.receiverId === viewerId);
    await lockPair(tx, viewerId, found.senderId);
    const request = await pendingRequest(tx, id, (r) => r.receiverId === viewerId);
    if (!accept) {
      return tx.friendRequest.update({
        where: { id },
        data: { status: "DECLINED", respondedAt: new Date() },
      });
    }
    await reachablePlayer(tx, viewerId, request.senderId);
    return becomeFriends(tx, request);
  });

// REL-01: the receiver's unread notification goes with the request.
export const cancelFriendRequest = (db: Db, viewerId: string, id: string) =>
  db.$transaction(async (tx) => {
    const found = await pendingRequest(tx, id, (request) => request.senderId === viewerId);
    await lockPair(tx, viewerId, found.receiverId);
    const request = await pendingRequest(tx, id, (r) => r.senderId === viewerId);
    await tx.notification.deleteMany({
      where: {
        event: "FRIEND_REQUEST_RECEIVED",
        recipientId: request.receiverId,
        actorId: viewerId,
        readAt: null,
      },
    });
    return tx.friendRequest.update({
      where: { id },
      data: { status: "CANCELLED", respondedAt: new Date() },
    });
  });

// REL-03
export const removeFriend = async (db: Db, viewerId: string, playerId: string) => {
  await db.friendship.deleteMany({ where: pairOf(viewerId, playerId) });
  return true;
};

// REL-04, D-012: no consent from the other player; not between friends (D-101).
export const follow = (db: Db, viewerId: string, playerId: string) =>
  db.$transaction(async (tx) => {
    await lockPair(tx, viewerId, playerId);
    const player = await reachablePlayer(tx, viewerId, playerId);
    if (await areFriends(tx, viewerId, playerId)) {
      throw new DomainError("INVALID_STATE", "Friends do not follow each other");
    }
    await tx.follow.createMany({
      data: [{ followerId: viewerId, followedId: playerId }],
      skipDuplicates: true,
    });
    return player;
  });

export const unfollow = async (db: Db, viewerId: string, playerId: string) => {
  await db.follow.deleteMany({ where: { followerId: viewerId, followedId: playerId } });
  const player = await db.player.findUnique({ where: { id: playerId } });
  if (!player) {
    throw new DomainError("NOT_FOUND");
  }
  return player;
};

const activePlayers = (db: Db, ids: string[]) =>
  db.player.findMany({ where: { id: { in: ids }, ...ACTIVE }, orderBy: { displayName: "asc" } });

// REL-05, D-101: suspended and deleted players are left out of every list.
export const friendsOf = async (db: Db, viewerId: string) => {
  const friendships = await db.friendship.findMany({
    where: { OR: [{ playerAId: viewerId }, { playerBId: viewerId }] },
  });
  return activePlayers(
    db,
    friendships.map((f) => (f.playerAId === viewerId ? f.playerBId : f.playerAId)),
  );
};

export const followingOf = async (db: Db, viewerId: string) =>
  activePlayers(
    db,
    (await db.follow.findMany({ where: { followerId: viewerId } })).map((f) => f.followedId),
  );

export const followersOf = async (db: Db, viewerId: string) =>
  activePlayers(
    db,
    (await db.follow.findMany({ where: { followedId: viewerId } })).map((f) => f.followerId),
  );

export const friendRequestsOf = async (db: Db, viewerId: string) => {
  const [incoming, outgoing] = await Promise.all([
    db.friendRequest.findMany({
      where: { status: "PENDING", receiverId: viewerId, sender: ACTIVE },
      orderBy: { createdAt: "desc" },
    }),
    db.friendRequest.findMany({
      where: { status: "PENDING", senderId: viewerId, receiver: ACTIVE },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  return { incoming, outgoing };
};

// The dot at „Znajomi” (D-101).
export const hasFriendRequests = async (db: Db, viewerId: string) =>
  (await db.friendRequest.count({
    where: { status: "PENDING", receiverId: viewerId, sender: ACTIVE },
  })) > 0;
