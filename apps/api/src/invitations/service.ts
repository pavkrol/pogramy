import type {
  CancelInvitationInput,
  InvitationsFilter,
  SendInvitationInput,
} from "@pogramy/validation";

import type { Db, Tx } from "../db.js";
import { DomainError } from "../graphql/errors.js";
import { notifyCancelled, notifyOtherParty } from "../notifications/service.js";
import { isDemoPlayer } from "../players/world.js";
import { warsawInstant, warsawNow } from "../time.js";
import { notifiedPartyId } from "./notified-party.js";

// D-076, SR-API-04: protection against spam and harassment.
export const MAX_INVITATIONS_PER_HOUR = 30;
export const MAX_PENDING_PER_INVITEE = 3;
const HOUR_MS = 60 * 60 * 1000;

const ensureInviteeVisible = async (db: Db, viewerId: string, inviteeId: string) => {
  const [invitee, block] = await Promise.all([
    db.player.findFirst({
      where: {
        id: inviteeId,
        isDemo: await isDemoPlayer(db, viewerId),
        onboardedAt: { not: null },
        suspendedAt: null,
        deletedAt: null,
      },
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
      tx.invitation.findFirst({
        where: {
          ...pair,
          status: "PENDING",
          slotStart: { lt: slotEnd, gt: new Date() },
          slotEnd: { gt: slotStart },
        },
      }),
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
    const invitation = await tx.invitation.create({
      data: { ...pair, clubId: input.clubId, slotStart, slotEnd },
    });
    await notifyOtherParty(tx, "INVITATION_RECEIVED", [invitation], viewerId);
    return invitation;
  });
};

const DAY_MINUTES = 24 * 60;

// GAME-04, GAME-09, D-078: a pending invitation whose slot has started is no longer offered.
export const listInvitations = (db: Db, viewerId: string, filter: InvitationsFilter) => {
  const parties =
    filter.box === "RECEIVED"
      ? { inviteeId: viewerId }
      : filter.box === "SENT"
        ? { inviterId: viewerId }
        : { OR: [{ inviteeId: viewerId }, { inviterId: viewerId }] };
  return db.invitation.findMany({
    where: {
      ...parties,
      ...(filter.status && { status: { in: filter.status } }),
      ...(filter.from && { slotEnd: { gt: warsawInstant(filter.from, 0) } }),
      ...(filter.to && { slotStart: { lt: warsawInstant(filter.to, DAY_MINUTES) } }),
      NOT: { status: "PENDING", slotStart: { lte: new Date() } },
    },
    orderBy: { slotStart: "asc" },
  });
};

const receivedInvitation = async (tx: Tx, viewerId: string, id: string) => {
  const invitation = await tx.invitation.findFirst({ where: { id, inviteeId: viewerId } });
  // SR-AUTHZ-03: someone else's invitation does not exist for the viewer.
  if (!invitation) {
    throw new DomainError("NOT_FOUND");
  }
  if (invitation.status !== "PENDING") {
    throw new DomainError("INVALID_STATE");
  }
  return invitation;
};

// GAME-04, D-016, D-027: one transaction; the exclusion constraint turns a clash into SLOT_TAKEN.
export const acceptInvitation = (db: Db, viewerId: string, id: string) =>
  db.$transaction(async (tx) => {
    const invitation = await receivedInvitation(tx, viewerId, id);
    const now = new Date();
    if (invitation.slotStart <= now) {
      throw new DomainError("SLOT_IN_PAST");
    }
    const accepted = await tx.invitation.update({
      where: { id },
      data: { status: "ACCEPTED", respondedAt: now, seenAt: null },
    });
    const overlapping = await tx.invitation.findMany({
      where: {
        inviteeId: viewerId,
        status: "PENDING",
        id: { not: id },
        slotStart: { lt: invitation.slotEnd },
        slotEnd: { gt: invitation.slotStart },
      },
    });
    await tx.invitation.updateMany({
      where: { id: { in: overlapping.map((other) => other.id) } },
      data: { status: "DECLINED", reason: "SLOT_TAKEN", closedAt: now },
    });
    await notifyOtherParty(tx, "INVITATION_ACCEPTED", [accepted], viewerId, now);
    await notifyOtherParty(tx, "INVITATION_DECLINED", overlapping, viewerId, now);
    return accepted;
  });

// GAME-05
export const declineInvitation = (db: Db, viewerId: string, id: string) =>
  db.$transaction(async (tx) => {
    const invitation = await receivedInvitation(tx, viewerId, id);
    const now = new Date();
    await notifyOtherParty(tx, "INVITATION_DECLINED", [invitation], viewerId, now);
    return tx.invitation.update({
      where: { id },
      data: {
        status: "DECLINED",
        reason: "BY_INVITEE",
        respondedAt: now,
        closedAt: now,
        seenAt: invitation.seenAt ?? now,
      },
    });
  });

// GAME-06, D-079: the inviter withdraws a pending invitation; either party cancels a game.
export const cancelInvitation = (db: Db, viewerId: string, input: CancelInvitationInput) =>
  db.$transaction(async (tx) => {
    const invitation = await tx.invitation.findFirst({
      where: { id: input.id, OR: [{ inviterId: viewerId }, { inviteeId: viewerId }] },
    });
    // SR-AUTHZ-03: someone else's invitation does not exist for the viewer.
    if (!invitation) {
      throw new DomainError("NOT_FOUND");
    }
    const isInviter = invitation.inviterId === viewerId;
    if (invitation.status === "PENDING" && !isInviter) {
      throw new DomainError("FORBIDDEN");
    }
    if (invitation.status !== "PENDING" && invitation.status !== "ACCEPTED") {
      throw new DomainError("INVALID_STATE");
    }
    const now = new Date();
    if (invitation.slotStart <= now) {
      throw new DomainError("SLOT_IN_PAST");
    }
    await notifyCancelled(tx, [invitation], viewerId, now);
    return tx.invitation.update({
      where: { id: invitation.id },
      data: {
        status: "CANCELLED",
        reason: isInviter ? "BY_INVITER" : "BY_INVITEE",
        cancellationMessage: input.message || null,
        closedAt: now,
        seenAt: null,
      },
    });
  });

// GAME-07, D-022, D-040: the inviter's pending invitations for the same club and identical slot.
export const completeTeam = (db: Db, viewerId: string, acceptedInvitationId: string) =>
  db.$transaction(async (tx) => {
    const accepted = await tx.invitation.findFirst({
      where: { id: acceptedInvitationId, inviterId: viewerId },
    });
    if (!accepted) {
      throw new DomainError("NOT_FOUND");
    }
    if (accepted.status !== "ACCEPTED") {
      throw new DomainError("NO_ACCEPTED_INVITATION");
    }
    const now = new Date();
    if (accepted.slotStart <= now) {
      throw new DomainError("SLOT_IN_PAST");
    }
    const pending = await tx.invitation.findMany({
      where: {
        inviterId: viewerId,
        clubId: accepted.clubId,
        slotStart: accepted.slotStart,
        slotEnd: accepted.slotEnd,
        status: "PENDING",
      },
    });
    const ids = pending.map((invitation) => invitation.id);
    await notifyCancelled(tx, pending, viewerId, now);
    await tx.invitation.updateMany({
      where: { id: { in: ids } },
      data: { status: "CANCELLED", reason: "SLOT_FILLED", closedAt: now, seenAt: null },
    });
    return tx.invitation.findMany({ where: { id: { in: ids } }, orderBy: { createdAt: "asc" } });
  });

// SYS-01: an unanswered invitation expires when its slot starts; nobody is notified.
export const expireInvitations = async (db: Db, now = new Date()) =>
  (
    await db.invitation.updateMany({
      where: { status: "PENDING", slotStart: { lte: now } },
      data: { status: "EXPIRED", closedAt: now },
    })
  ).count;

// D-078, D-079: only changes the viewer is to be notified of are marked.
export const markInvitationsSeen = async (db: Db, viewerId: string, ids: string[]) => {
  const unseen = await db.invitation.findMany({
    where: {
      id: { in: ids },
      seenAt: null,
      OR: [{ inviterId: viewerId }, { inviteeId: viewerId }],
    },
  });
  await db.invitation.updateMany({
    where: {
      id: {
        in: unseen
          .filter((invitation) => notifiedPartyId(invitation) === viewerId)
          .map((invitation) => invitation.id),
      },
    },
    data: { seenAt: new Date() },
  });
  return true;
};

export const hasNewInvitations = async (db: Db, viewerId: string) =>
  (await db.invitation.count({
    where: { inviteeId: viewerId, status: "PENDING", seenAt: null, slotStart: { gt: new Date() } },
  })) > 0;

// D-079: the dot at „Terminarz”.
export const hasScheduleUpdates = async (db: Db, viewerId: string) => {
  const unseen = await db.invitation.findMany({
    where: {
      OR: [{ inviterId: viewerId }, { inviteeId: viewerId }],
      status: { in: ["ACCEPTED", "CANCELLED"] },
      seenAt: null,
      slotStart: { gt: new Date() },
    },
  });
  return unseen.some((invitation) => notifiedPartyId(invitation) === viewerId);
};
