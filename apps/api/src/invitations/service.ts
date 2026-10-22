import type { SendInvitationInput } from "@pogramy/validation";

import type { Db } from "../db.js";
import { DomainError } from "../graphql/errors.js";
import { warsawInstant, warsawNow } from "../time.js";

// D-076, SR-API-04: protection against spam and harassment.
export const MAX_INVITATIONS_PER_HOUR = 30;
export const MAX_PENDING_PER_INVITEE = 3;
const HOUR_MS = 60 * 60 * 1000;

const ensureInviteeVisible = async (db: Db, viewerId: string, inviteeId: string) => {
  const [invitee, block] = await Promise.all([
    db.player.findFirst({
      where: { id: inviteeId, onboardedAt: { not: null }, suspendedAt: null, deletedAt: null },
      select: { id: true },
    }),
    db.block.findFirst({
      where: {
        OR: [
          { blockerId: viewerId, blockedId: inviteeId },
          { blockerId: inviteeId, blockedId: viewerId },
        ],
      },
    }),
  ]);
  // D-046: a blocked player sees NOT_FOUND, so the block is not revealed.
  if (!invitee || inviteeId === viewerId || (block && block.blockerId === inviteeId)) {
    throw new DomainError("NOT_FOUND");
  }
  if (block) {
    throw new DomainError("BLOCKED");
  }
};

const ensureActiveClub = async (db: Db, clubId: string) => {
  const club = await db.club.findFirst({
    where: { id: clubId, active: true },
    select: { id: true },
  });
  if (!club) {
    throw new DomainError("VALIDATION_FAILED", "Invalid input", {
      fields: [{ path: "clubId", message: "Wybierz klub z listy" }],
    });
  }
};

// GAME-03: D-022, D-034, D-046, D-075, D-076
export const sendInvitation = async (db: Db, viewerId: string, input: SendInvitationInput) => {
  const now = warsawNow();
  if (input.date === now.date && input.start <= now.minute) {
    throw new DomainError("SLOT_IN_PAST");
  }
  const viewer = await db.player.findUniqueOrThrow({
    where: { id: viewerId },
    select: { onboardedAt: true },
  });
  if (!viewer.onboardedAt) {
    throw new DomainError("ONBOARDING_REQUIRED");
  }
  await ensureInviteeVisible(db, viewerId, input.inviteeId);
  await ensureActiveClub(db, input.clubId);

  const slotStart = warsawInstant(input.date, input.start);
  const slotEnd = warsawInstant(input.date, input.end);
  const pair = { inviterId: viewerId, inviteeId: input.inviteeId };
  const overlapping = { slotStart: { lt: slotEnd }, slotEnd: { gt: slotStart } };

  return db.$transaction(async (tx) => {
    const [sentLastHour, pending, duplicate, declined] = await Promise.all([
      tx.invitation.count({
        where: { inviterId: viewerId, createdAt: { gt: new Date(Date.now() - HOUR_MS) } },
      }),
      tx.invitation.count({ where: { ...pair, status: "PENDING", slotStart: { gt: new Date() } } }),
      tx.invitation.findFirst({ where: { ...pair, status: "PENDING", ...overlapping } }),
      tx.invitation.findFirst({
        where: { ...pair, status: "DECLINED", reason: "BY_INVITEE", ...overlapping },
      }),
    ]);
    if (sentLastHour >= MAX_INVITATIONS_PER_HOUR) {
      throw new DomainError("RATE_LIMITED");
    }
    if (duplicate) {
      throw new DomainError("DUPLICATE_INVITATION");
    }
    if (declined) {
      throw new DomainError("REINVITE_NOT_ALLOWED");
    }
    if (pending >= MAX_PENDING_PER_INVITEE) {
      throw new DomainError("TOO_MANY_PENDING_INVITATIONS");
    }
    return tx.invitation.create({
      data: { ...pair, clubId: input.clubId, slotStart, slotEnd },
    });
  });
};
