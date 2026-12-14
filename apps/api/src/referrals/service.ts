import { randomBytes } from "node:crypto";

import type { Db } from "../db.js";
import type { Prisma } from "../generated/prisma/client.js";
import { DomainError } from "../graphql/errors.js";
import { sendFriendRequest } from "../relationships/service.js";

type Tx = Prisma.TransactionClient;

const ACTIVE = { onboardedAt: { not: null }, suspendedAt: null, deletedAt: null };

// SR-PRIV-04: 128 random bits, URL-safe.
const newToken = () => randomBytes(16).toString("base64url");

export const referralUrl = (webUrl: string, token: string) => `${webUrl}/i/${token}`;

const createLink = (tx: Tx, creatorId: string) =>
  tx.referral.create({ data: { creatorId, token: newToken() } });

// REF-01, D-103: one permanent link per player, created the first time it is shown.
export const referralLinkOf = (db: Db, playerId: string) =>
  db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM players WHERE id = ${playerId}::uuid FOR UPDATE`;
    const current = await tx.referral.findFirst({
      where: { creatorId: playerId, revokedAt: null },
    });
    return current ?? createLink(tx, playerId);
  });

// REF-02, D-103: the previous link stops working at once.
export const regenerateReferralLink = (db: Db, playerId: string) =>
  db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM players WHERE id = ${playerId}::uuid FOR UPDATE`;
    const player = await tx.player.findUniqueOrThrow({ where: { id: playerId } });
    if (!player.onboardedAt) {
      throw new DomainError("ONBOARDING_REQUIRED");
    }
    await tx.referral.updateMany({
      where: { creatorId: playerId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return createLink(tx, playerId);
  });

// SR-PRIV-04, D-106: the creator of a link in use, if still active and not of the demo world.
export const referralCreator = async (db: Db, token: string) => {
  const referral = await db.referral.findFirst({
    where: { token, revokedAt: null, creator: { ...ACTIVE, isDemo: false } },
    include: { creator: true },
  });
  return referral?.creator ?? null;
};

// REF-03, REF-04: an ordinary friend request; the link is not used up (D-103).
export const acceptReferralAsFriend = async (db: Db, viewerId: string, token: string) => {
  const creator = await referralCreator(db, token);
  if (!creator || creator.id === viewerId) {
    return false;
  }
  try {
    await sendFriendRequest(db, viewerId, creator.id);
    return true;
  } catch (error) {
    if (
      error instanceof DomainError &&
      (error.extensions.code === "NOT_FOUND" || error.extensions.code === "INVALID_STATE")
    ) {
      return false;
    }
    throw error;
  }
};
