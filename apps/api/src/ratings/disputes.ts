import {
  type DisputeNoShowInput,
  MAX_NO_SHOW_DISPUTES,
  NO_SHOW_DISPUTE_DAYS,
  NO_SHOW_DISPUTE_WINDOW_DAYS,
} from "@pogramy/validation";

import { logAction } from "../admin/log.js";
import type { Db } from "../db.js";
import type { Prisma } from "../generated/prisma/client.js";
import { DomainError } from "../graphql/errors.js";
import type { NoShowDisputeAvailability } from "../graphql/generated/resolvers-types.js";
import { conversationSnapshot } from "../safety/service.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const daysBefore = (now: Date, days: number) => new Date(now.getTime() - days * DAY_MS);

// GAME-13, D-031: a submitted no-show on the viewer, within the dispute week and not closed.
const openAbsenceFilter = (viewerId: string, now: Date): Prisma.AttendanceCheckWhereInput => ({
  kind: "INVITER_RATES_INVITEE",
  status: "SUBMITTED",
  attended: false,
  absenceClosedAt: null,
  submittedAt: { gt: daysBefore(now, NO_SHOW_DISPUTE_DAYS) },
  invitation: { inviteeId: viewerId },
});

const disputeState = async (db: Db, viewerId: string, now: Date) => {
  const [player, recent] = await Promise.all([
    db.player.findUniqueOrThrow({ where: { id: viewerId } }),
    db.report.findMany({
      where: {
        reporterId: viewerId,
        type: "NO_SHOW_DISPUTE",
        createdAt: { gt: daysBefore(now, NO_SHOW_DISPUTE_WINDOW_DAYS) },
      },
      orderBy: { createdAt: "asc" },
      select: { createdAt: true },
    }),
  ]);
  if (player.noShowDisputesBlockedAt) {
    return { dispute: "BLOCKED" as const, nextDisputeAt: null };
  }
  const [oldest] = recent;
  if (oldest && recent.length >= MAX_NO_SHOW_DISPUTES) {
    return {
      dispute: "LIMIT_REACHED" as const,
      nextDisputeAt: new Date(oldest.createdAt.getTime() + NO_SHOW_DISPUTE_WINDOW_DAYS * DAY_MS),
    };
  }
  return { dispute: "AVAILABLE" as const, nextDisputeAt: null };
};

export interface AbsenceView {
  id: string;
  invitationId: string;
  disputeUntil: Date;
  dispute: NoShowDisputeAvailability;
  nextDisputeAt: Date | null;
}

export const listAbsences = async (db: Db, viewerId: string, now = new Date()) => {
  const checks = await db.attendanceCheck.findMany({
    where: openAbsenceFilter(viewerId, now),
    orderBy: { submittedAt: "asc" },
  });
  if (checks.length === 0) {
    return [];
  }
  const state = await disputeState(db, viewerId, now);
  return checks.map((check): AbsenceView => ({
    id: check.id,
    invitationId: check.invitationId,
    disputeUntil: new Date((check.submittedAt ?? now).getTime() + NO_SHOW_DISPUTE_DAYS * DAY_MS),
    ...state,
  }));
};

const findOpenAbsence = async (db: Db, viewerId: string, id: string, now: Date) => {
  const check = await db.attendanceCheck.findFirst({
    where: { id, ...openAbsenceFilter(viewerId, now) },
    include: { invitation: true },
  });
  if (!check) {
    throw new DomainError("INVALID_STATE");
  }
  return check;
};

export const closeAbsence = async (db: Db, viewerId: string, id: string) => {
  const now = new Date();
  await findOpenAbsence(db, viewerId, id, now);
  await db.attendanceCheck.update({ where: { id }, data: { absenceClosedAt: now } });
  return true;
};

// GAME-13, D-032, D-092: the absent invitee reports the inviter; the copy only when chosen.
export const disputeNoShow = async (db: Db, viewerId: string, input: DisputeNoShowInput) => {
  const now = new Date();
  const check = await findOpenAbsence(db, viewerId, input.attendanceCheckId, now);
  const state = await disputeState(db, viewerId, now);
  if (state.dispute === "BLOCKED") {
    throw new DomainError("FORBIDDEN");
  }
  if (state.dispute === "LIMIT_REACHED") {
    throw new DomainError("RATE_LIMITED");
  }
  const inviterId = check.invitation.inviterId;
  const copy = input.includeConversation
    ? await conversationSnapshot(db, viewerId, inviterId)
    : null;
  await db.$transaction([
    db.report.create({
      data: {
        reporterId: viewerId,
        reportedId: inviterId,
        type: "NO_SHOW_DISPUTE",
        attendanceCheckId: check.id,
        body: input.body,
        conversationId: copy?.conversationId,
        conversationSnapshot: copy?.snapshot,
      },
    }),
    db.attendanceCheck.update({ where: { id: check.id }, data: { absenceClosedAt: now } }),
  ]);
  return true;
};

// D-031, D-092: a voided no-show stops counting; the invitee's level rating counts again if it was sent.
export const voidNoShow = async (tx: Prisma.TransactionClient, attendanceCheckId: string) => {
  const check = await tx.attendanceCheck.update({
    where: { id: attendanceCheckId },
    data: { status: "VOIDED" },
  });
  await tx.attendanceCheck.updateMany({
    where: {
      invitationId: check.invitationId,
      kind: "INVITEE_RATES_INVITER",
      status: "CANCELLED",
      submittedAt: { not: null },
    },
    data: { status: "SUBMITTED" },
  });
};

// ADM-04, D-092: the block stays until an admin lifts it.
export const setNoShowDisputesBlocked = (
  db: Db,
  adminId: string,
  playerId: string,
  isBlocked: boolean,
) =>
  db.$transaction(async (tx) => {
    const player = await tx.player.findUnique({ where: { id: playerId } });
    if (!player || player.deletedAt) {
      throw new DomainError("NOT_FOUND");
    }
    if ((player.noShowDisputesBlockedAt !== null) === isBlocked) {
      throw new DomainError("INVALID_STATE");
    }
    const updated = await tx.player.update({
      where: { id: playerId },
      data: { noShowDisputesBlockedAt: isBlocked ? new Date() : null },
    });
    await logAction(tx, {
      adminId,
      action: isBlocked ? "NO_SHOW_DISPUTES_BLOCKED" : "NO_SHOW_DISPUTES_UNBLOCKED",
      targetPlayerId: playerId,
    });
    return updated;
  });

export const recentNoShowDisputes = (db: Db, playerId: string, now = new Date()) =>
  db.report.count({
    where: {
      reporterId: playerId,
      type: "NO_SHOW_DISPUTE",
      createdAt: { gt: daysBefore(now, NO_SHOW_DISPUTE_WINDOW_DAYS) },
    },
  });
