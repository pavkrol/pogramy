import {
  type RateInviteeInput,
  type RateInviterInput,
  RATING_EXPIRY_DAYS,
} from "@pogramy/validation";

import type { Db } from "../db.js";
import type { AttendanceCheck, Prisma } from "../generated/prisma/client.js";
import { DomainError } from "../graphql/errors.js";
import { notify, notifyOtherParty } from "../notifications/service.js";

const DAY_MS = 24 * 60 * 60 * 1000;

export interface AttendanceSummary {
  attended: number;
  rated: number;
}

export interface LevelAssessmentSummary {
  correct: number;
  shouldBeHigher: number;
  shouldBeLower: number;
  rated: number;
}

// SYS-03, D-033: both ratings as soon as the slot ends; the unique key makes a repeated run harmless.
export const requestRatings = async (db: Db, now = new Date()) => {
  const games = await db.invitation.findMany({
    where: { status: "ACCEPTED", slotEnd: { lte: now }, attendanceChecks: { none: {} } },
    select: { id: true, inviterId: true, inviteeId: true },
  });
  const [{ count }] = await db.$transaction([
    db.attendanceCheck.createMany({
      data: games.flatMap(({ id }) => [
        { invitationId: id, kind: "INVITER_RATES_INVITEE" as const, requestedAt: now },
        { invitationId: id, kind: "INVITEE_RATES_INVITER" as const, requestedAt: now },
      ]),
      skipDuplicates: true,
    }),
    notify(
      db,
      games.flatMap((game) => [
        {
          event: "RATING_REQUEST" as const,
          recipientId: game.inviterId,
          actorId: game.inviteeId,
          invitationId: game.id,
        },
        {
          event: "RATING_REQUEST" as const,
          recipientId: game.inviteeId,
          actorId: game.inviterId,
          invitationId: game.id,
        },
      ]),
      now,
    ),
  ]);
  return count;
};

// D-091: a week after the game a rating no longer counts as wanted.
export const expireRatings = async (db: Db, now = new Date()) =>
  (
    await db.attendanceCheck.updateMany({
      where: {
        status: "REQUESTED",
        requestedAt: { lte: new Date(now.getTime() - RATING_EXPIRY_DAYS * DAY_MS) },
      },
      data: { status: "EXPIRED" },
    })
  ).count;

const raterFilter = (viewerId: string): Prisma.AttendanceCheckWhereInput => ({
  OR: [
    { kind: "INVITER_RATES_INVITEE", invitation: { inviterId: viewerId } },
    { kind: "INVITEE_RATES_INVITER", invitation: { inviteeId: viewerId } },
  ],
});

export const pendingRatings = (db: Db, viewerId: string) =>
  db.attendanceCheck.findMany({
    where: { status: "REQUESTED", ...raterFilter(viewerId) },
    orderBy: [{ invitation: { slotEnd: "asc" } }, { id: "asc" }],
  });

export const myRatingsFor = async (db: Db, viewerId: string, invitationIds: readonly string[]) => {
  const checks = await db.attendanceCheck.findMany({
    where: { invitationId: { in: [...invitationIds] }, ...raterFilter(viewerId) },
  });
  return invitationIds.map(
    (invitationId) => checks.find((check) => check.invitationId === invitationId) ?? null,
  );
};

const findOwnRequest = async (
  tx: Prisma.TransactionClient,
  viewerId: string,
  id: string,
  kind: AttendanceCheck["kind"],
) => {
  const check = await tx.attendanceCheck.findFirst({
    where: { id, kind, ...raterFilter(viewerId) },
  });
  // SR-AUTHZ-03: someone else's rating does not exist for the viewer.
  if (!check) {
    throw new DomainError("NOT_FOUND");
  }
  if (check.status !== "REQUESTED") {
    throw new DomainError("INVALID_STATE");
  }
  return check;
};

// D-093: a level rating counts only while the rated player keeps the level it was given against.
const levelOf = async (tx: Prisma.TransactionClient, playerId: string) =>
  (await tx.player.findUniqueOrThrow({ where: { id: playerId }, select: { level: true } })).level;

// GAME-10, D-031: marking the invitee absent cancels their rating of the inviter, also a submitted one.
export const rateInvitee = (db: Db, viewerId: string, input: RateInviteeInput) =>
  db.$transaction(async (tx) => {
    const check = await findOwnRequest(
      tx,
      viewerId,
      input.attendanceCheckId,
      "INVITER_RATES_INVITEE",
    );
    if (!input.attended) {
      await tx.attendanceCheck.updateMany({
        where: {
          invitationId: check.invitationId,
          kind: "INVITEE_RATES_INVITER",
          status: { in: ["REQUESTED", "SUBMITTED"] },
        },
        data: { status: "CANCELLED" },
      });
    }
    const invitation = await tx.invitation.findUniqueOrThrow({
      where: { id: check.invitationId },
    });
    if (!input.attended) {
      // D-032: the only rating the rated player learns about.
      await notifyOtherParty(tx, "MARKED_ABSENT", [invitation], viewerId);
    }
    return tx.attendanceCheck.update({
      where: { id: check.id },
      data: {
        status: "SUBMITTED",
        attended: input.attended,
        levelAssessment: input.attended ? input.levelAssessment : null,
        ratedLevel: input.attended ? await levelOf(tx, invitation.inviteeId) : null,
        submittedAt: new Date(),
      },
    });
  });

// GAME-12
export const rateInviter = (db: Db, viewerId: string, input: RateInviterInput) =>
  db.$transaction(async (tx) => {
    const check = await findOwnRequest(
      tx,
      viewerId,
      input.attendanceCheckId,
      "INVITEE_RATES_INVITER",
    );
    const invitation = await tx.invitation.findUniqueOrThrow({
      where: { id: check.invitationId },
    });
    return tx.attendanceCheck.update({
      where: { id: check.id },
      data: {
        status: "SUBMITTED",
        levelAssessment: input.levelAssessment,
        ratedLevel: await levelOf(tx, invitation.inviterId),
        submittedAt: new Date(),
      },
    });
  });

// D-031: only aggregates leave the API; one query for a whole list of players.
export const attendanceOf = async (db: Db, playerIds: readonly string[]) => {
  const rows = await db.$queryRaw<{ playerId: string; attended: boolean; count: bigint }[]>`
    SELECT i.invitee_id AS "playerId", c.attended, COUNT(*) AS count
    FROM attendance_checks c JOIN invitations i ON i.id = c.invitation_id
    WHERE c.kind = 'INVITER_RATES_INVITEE' AND c.status = 'SUBMITTED'
      AND i.invitee_id = ANY(${[...playerIds]}::uuid[])
    GROUP BY 1, 2`;
  return playerIds.map((playerId): AttendanceSummary => {
    const own = rows.filter((row) => row.playerId === playerId);
    const attended = Number(own.find((row) => row.attended)?.count ?? 0);
    return { attended, rated: own.reduce((sum, row) => sum + Number(row.count), 0) };
  });
};

export const levelAssessmentOf = async (db: Db, playerIds: readonly string[]) => {
  const rows = await db.$queryRaw<
    { playerId: string; levelAssessment: AttendanceCheck["levelAssessment"]; count: bigint }[]
  >`
    SELECT CASE WHEN c.kind = 'INVITER_RATES_INVITEE' THEN i.invitee_id ELSE i.inviter_id END AS "playerId",
      c.level_assessment AS "levelAssessment", COUNT(*) AS count
    FROM attendance_checks c JOIN invitations i ON i.id = c.invitation_id
      JOIN players p
        ON p.id = CASE WHEN c.kind = 'INVITER_RATES_INVITEE' THEN i.invitee_id ELSE i.inviter_id END
    WHERE c.status = 'SUBMITTED' AND c.level_assessment IS NOT NULL
      AND c.rated_level = p.level
      AND CASE WHEN c.kind = 'INVITER_RATES_INVITEE' THEN i.invitee_id ELSE i.inviter_id END
        = ANY(${[...playerIds]}::uuid[])
    GROUP BY 1, 2`;
  return playerIds.map((playerId): LevelAssessmentSummary => {
    const countOf = (value: AttendanceCheck["levelAssessment"]) =>
      Number(
        rows.find((row) => row.playerId === playerId && row.levelAssessment === value)?.count ?? 0,
      );
    const correct = countOf("CORRECT");
    const shouldBeHigher = countOf("SHOULD_BE_HIGHER");
    const shouldBeLower = countOf("SHOULD_BE_LOWER");
    return {
      correct,
      shouldBeHigher,
      shouldBeLower,
      rated: correct + shouldBeHigher + shouldBeLower,
    };
  });
};
