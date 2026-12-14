import type { ReportPlayerInput } from "@pogramy/validation";

import { findConversation } from "../conversations/service.js";
import type { Db } from "../db.js";
import { DomainError } from "../graphql/errors.js";
import { notifyCancelled } from "../notifications/service.js";
import { isDemoPlayer } from "../players/world.js";

// D-086, SR-API-04: protection against abuse of blocks and reports.
export const MAX_BLOCKS_PER_HOUR = 20;
export const MAX_REPORTS_PER_DAY = 10;
const MAX_SNAPSHOT_MESSAGES = 500;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const otherPlayer = async (db: Db, viewerId: string, playerId: string) => {
  const player = await db.player.findFirst({
    where: {
      id: playerId,
      isDemo: await isDemoPlayer(db, viewerId),
      onboardedAt: { not: null },
      suspendedAt: null,
      deletedAt: null,
    },
  });
  if (!player || player.id === viewerId) {
    throw new DomainError("NOT_FOUND");
  }
  return player;
};

const bothWays = (viewerId: string, playerId: string) => [
  { a: viewerId, b: playerId },
  { a: playerId, b: viewerId },
];

// SEC-01, D-020, D-037, D-046: one transaction; the other party sees ordinary cancellations.
export const blockPlayer = async (db: Db, viewerId: string, playerId: string) => {
  const player = await otherPlayer(db, viewerId, playerId);
  const recent = await db.block.count({
    where: { blockerId: viewerId, createdAt: { gt: new Date(Date.now() - HOUR_MS) } },
  });
  if (recent >= MAX_BLOCKS_PER_HOUR) {
    throw new DomainError("RATE_LIMITED");
  }
  const pair = bothWays(viewerId, playerId);
  const now = new Date();
  await db.$transaction(async (tx) => {
    await tx.block.upsert({
      where: { blockerId_blockedId: { blockerId: viewerId, blockedId: playerId } },
      create: { blockerId: viewerId, blockedId: playerId },
      update: {},
    });
    await tx.friendship.deleteMany({
      where: { OR: pair.map(({ a, b }) => ({ playerAId: a, playerBId: b })) },
    });
    await tx.follow.deleteMany({
      where: { OR: pair.map(({ a, b }) => ({ followerId: a, followedId: b })) },
    });
    await tx.friendRequest.updateMany({
      where: { status: "PENDING", OR: pair.map(({ a, b }) => ({ senderId: a, receiverId: b })) },
      data: { status: "CANCELLED", respondedAt: now },
    });
    const open = {
      status: { in: ["PENDING" as const, "ACCEPTED" as const] },
      slotStart: { gt: now },
      OR: pair.map(({ a, b }) => ({ inviterId: a, inviteeId: b })),
    };
    // D-020: reads like any other cancellation, so the block is not revealed.
    await notifyCancelled(tx, await tx.invitation.findMany({ where: open }), viewerId, now);
    await tx.invitation.updateMany({
      where: open,
      data: {
        status: "CANCELLED",
        reason: "BLOCKED",
        blockedById: viewerId,
        cancellationMessage: null,
        closedAt: now,
        seenAt: null,
      },
    });
  });
  return player;
};

// SEC-01, D-086: relationships and cancelled invitations do not come back.
export const unblockPlayer = async (db: Db, viewerId: string, playerId: string) => {
  const player = await otherPlayer(db, viewerId, playerId);
  await db.block.deleteMany({ where: { blockerId: viewerId, blockedId: playerId } });
  return player;
};

// D-048: the pair's messages at report time; null when the two never wrote.
export const conversationSnapshot = async (db: Db, viewerId: string, playerId: string) => {
  const conversation = await findConversation(db, viewerId, playerId);
  if (!conversation) {
    return null;
  }
  const messages = await db.message.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "desc" },
    take: MAX_SNAPSHOT_MESSAGES,
    select: { authorId: true, body: true, createdAt: true },
  });
  return {
    conversationId: conversation.id,
    snapshot: messages.reverse().map((message) => ({
      authorId: message.authorId,
      body: message.body,
      createdAt: message.createdAt.toISOString(),
    })),
  };
};

// SEC-02, D-048, D-086: stored for the admin; from a conversation with a copy of it.
export const reportPlayer = async (db: Db, viewerId: string, input: ReportPlayerInput) => {
  await otherPlayer(db, viewerId, input.playerId);
  const recent = await db.report.count({
    where: { reporterId: viewerId, createdAt: { gt: new Date(Date.now() - DAY_MS) } },
  });
  if (recent >= MAX_REPORTS_PER_DAY) {
    throw new DomainError("RATE_LIMITED");
  }
  const copy = input.fromConversation
    ? await conversationSnapshot(db, viewerId, input.playerId)
    : null;
  if (input.fromConversation && !copy) {
    throw new DomainError("NOT_FOUND");
  }
  await db.report.create({
    data: {
      reporterId: viewerId,
      reportedId: input.playerId,
      type: "ABUSE",
      category: input.category,
      body: input.body || null,
      conversationId: copy?.conversationId,
      conversationSnapshot: copy?.snapshot,
    },
  });
  return true;
};
