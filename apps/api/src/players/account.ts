import type { UpdateProfileInput } from "@pogramy/validation";

import { ensureActiveClubs } from "../clubs/service.js";
import type { Db } from "../db.js";
import type { Prisma } from "../generated/prisma/client.js";
import { DomainError } from "../graphql/errors.js";
import { submitDescription } from "../moderation/descriptions.js";
import { notifyCancelled } from "../notifications/service.js";
import { deletePhotosOf } from "../photos/service.js";

export const DELETED_DISPLAY_NAME = "Usunięte konto";

// PRO-02, D-093, D-100: the profile and its clubs in one transaction.
export const updateProfile = (db: Db, playerId: string, input: UpdateProfileInput) =>
  db.$transaction(async (tx) => {
    const { clubIds, playingSince, bio, ...profile } = input;
    // Updating the row first locks it, so concurrent saves replace the clubs one after another.
    const { count } = await tx.player.updateMany({
      where: { id: playerId, onboardedAt: { not: null } },
      data: { ...profile, playingSince: new Date(`${playingSince}T00:00:00Z`) },
    });
    if (count === 0) {
      throw new DomainError("ONBOARDING_REQUIRED");
    }
    await submitDescription(tx, playerId, bio);
    await ensureActiveClubs(tx, clubIds);
    await tx.playerClub.deleteMany({ where: { playerId } });
    await tx.playerClub.createMany({ data: clubIds.map((clubId) => ({ playerId, clubId })) });
    return tx.player.findUniqueOrThrow({ where: { id: playerId } });
  });

export const ensureNameMatches = (displayName: string, typed: string) => {
  if (typed.trim() !== displayName) {
    throw new DomainError("VALIDATION_FAILED", "Invalid input", {
      fields: [{ path: "displayName", message: "Imię się nie zgadza" }],
    });
  }
};

// ACC-06, ADM-05, D-019, D-037, D-048: the row stays for game history; everything personal goes.
// Returns the photo keys to remove from storage once the transaction commits (D-108).
export const anonymisePlayer = async (tx: Prisma.TransactionClient, playerId: string) => {
  const now = new Date();
  const player = await tx.player.findUniqueOrThrow({ where: { id: playerId } });
  const open = {
    status: { in: ["PENDING" as const, "ACCEPTED" as const] },
    slotStart: { gt: now },
    OR: [{ inviterId: playerId }, { inviteeId: playerId }],
  };
  await notifyCancelled(tx, await tx.invitation.findMany({ where: open }), playerId, now);
  await tx.notification.deleteMany({ where: { recipientId: playerId } });
  await tx.invitation.updateMany({
    where: open,
    data: { status: "CANCELLED", reason: "ACCOUNT_CLOSED", closedAt: now, seenAt: null },
  });
  await tx.message.updateMany({ where: { authorId: playerId }, data: { body: null } });
  await tx.friendship.deleteMany({
    where: { OR: [{ playerAId: playerId }, { playerBId: playerId }] },
  });
  await tx.friendRequest.deleteMany({
    where: { OR: [{ senderId: playerId }, { receiverId: playerId }] },
  });
  await tx.follow.deleteMany({
    where: { OR: [{ followerId: playerId }, { followedId: playerId }] },
  });
  await tx.block.deleteMany({ where: { OR: [{ blockerId: playerId }, { blockedId: playerId }] } });
  await tx.referral.updateMany({
    where: { creatorId: playerId, revokedAt: null },
    data: { revokedAt: now },
  });
  await tx.playerClub.deleteMany({ where: { playerId } });
  await tx.recurringWindow.deleteMany({ where: { playerId } });
  await tx.oneOffWindow.deleteMany({ where: { playerId } });
  await tx.session.deleteMany({ where: { playerId } });
  await tx.authIdentity.deleteMany({ where: { playerId } });
  await tx.pushDevice.deleteMany({ where: { playerId } });
  await tx.profileDescription.deleteMany({ where: { playerId } });
  const photoKeys = await deletePhotosOf(tx, playerId);
  // Better Auth keys sign-in tokens by the email or, for a password reset, by the player id.
  await tx.verification.deleteMany({
    where: { OR: [{ value: { contains: player.email } }, { value: playerId }] },
  });
  await tx.player.update({
    where: { id: playerId },
    data: {
      email: `deleted-${playerId}@deleted.invalid`,
      emailVerified: false,
      displayName: DELETED_DISPLAY_NAME,
      avatarUrl: null,
      preferredSide: null,
      level: null,
      playingSince: null,
      activities: [],
      bio: null,
      availabilityPausedUntil: null,
      disabledNotificationTypes: [],
      role: "PLAYER",
      deletedAt: now,
    },
  });
  return { email: player.email, photoKeys };
};

// ACC-06: returns the address the confirmation goes to, read before it is anonymised.
export const deleteAccount = (db: Db, playerId: string, typedName: string) =>
  db.$transaction(async (tx) => {
    const player = await tx.player.findUniqueOrThrow({ where: { id: playerId } });
    // D-106: the shared demo account stays for the next visitor.
    if (player.isDemo) {
      throw new DomainError("FORBIDDEN");
    }
    ensureNameMatches(player.displayName, typedName);
    // D-087: the app never stays without an admin.
    if (
      player.role === "ADMIN" &&
      (await tx.player.count({ where: { role: "ADMIN", deletedAt: null } })) <= 1
    ) {
      throw new DomainError("INVALID_STATE");
    }
    return anonymisePlayer(tx, playerId);
  });
