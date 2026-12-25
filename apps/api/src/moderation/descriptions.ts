import type { RejectContentInput } from "@pogramy/validation";
import type { FastifyBaseLogger } from "fastify";

import { logAction } from "../admin/log.js";
import type { Db } from "../db.js";
import type { ContentStatus, Prisma, ProfileDescription } from "../generated/prisma/client.js";
import { DomainError } from "../graphql/errors.js";
import { RateLimiter } from "../graphql/rate-limit.js";
import { notify } from "../notifications/service.js";
import type { CheckResult, ContentChecker } from "./checker.js";

type Tx = Prisma.TransactionClient;

const MINUTE_MS = 60 * 1000;
export const DAY_MS = 24 * 60 * MINUTE_MS;
export const MAX_DESCRIPTION_CHANGES_PER_DAY = 5;
export const MAX_CHECK_ATTEMPTS = 3;
// The admin sees the model's decisions this long; rejected descriptions are kept for a review request as long.
export const DECISION_DAYS = 30;
export const RETRY_DELAYS_MS = [MINUTE_MS, 5 * MINUTE_MS];
export const BATCH_SIZE = 20;

const changeLimiter = new RateLimiter();

const NOT_APPROVED: ContentStatus[] = ["PENDING", "IN_REVIEW", "REJECTED"];

const newestOf = (tx: Tx | Db, playerId: string) =>
  tx.profileDescription.findFirst({ where: { playerId }, orderBy: { createdAt: "desc" } });

// PRO-01, PRO-02, D-105: called in the profile's transaction, after the player row is updated.
export const submitDescription = async (tx: Tx, playerId: string, text: string | undefined) => {
  const player = await tx.player.findUniqueOrThrow({ where: { id: playerId } });
  const newest = await newestOf(tx, playerId);
  const isWaitingOrRejected = newest !== null && newest.status !== "APPROVED";
  if (!text || text === player.bio) {
    // A shown description the one-off check flagged stays in the admin's queue.
    await tx.profileDescription.deleteMany({
      where: { playerId, status: { in: NOT_APPROVED }, ...(text ? { text: { not: text } } : {}) },
    });
    if (!text) {
      await tx.player.update({ where: { id: playerId }, data: { bio: null } });
    }
    return;
  }
  // Saving the profile again sends the same text; it is checked once.
  if (isWaitingOrRejected && newest.text === text) {
    return;
  }
  // SR-API-11: replaced versions are deleted, so the count lives in the process, as for photos.
  if (
    !changeLimiter.tryTake(
      [{ key: playerId, windows: [[MAX_DESCRIPTION_CHANGES_PER_DAY, DAY_MS]] }],
      1,
    )
  ) {
    throw new DomainError("RATE_LIMITED");
  }
  await tx.profileDescription.deleteMany({ where: { playerId, status: { in: NOT_APPROVED } } });
  await tx.profileDescription.create({ data: { playerId, text, checkDueAt: new Date() } });
};

// The viewer's newest description that is not approved yet, while there is one.
export const descriptionReviewOf = async (db: Db, playerId: string) => {
  const newest = await newestOf(db, playerId);
  return newest && newest.status !== "APPROVED" ? newest : null;
};

export const canRequestReview = (description: ProfileDescription) =>
  description.status === "REJECTED" &&
  description.reviewedById === null &&
  description.reviewRequestedAt === null;

// PRO-04: once per version, only for the model's rejection; demo content never reaches the admin.
export const requestDescriptionReview = async (db: Db, playerId: string) =>
  db.$transaction(async (tx) => {
    const player = await tx.player.findUniqueOrThrow({ where: { id: playerId } });
    if (player.isDemo) {
      throw new DomainError("FORBIDDEN");
    }
    const newest = await newestOf(tx, playerId);
    if (!newest || !canRequestReview(newest)) {
      throw new DomainError("INVALID_STATE");
    }
    // The player may have saved another description since this one was read.
    const { count } = await tx.profileDescription.updateMany({
      where: { id: newest.id, status: "REJECTED", reviewRequestedAt: null },
      data: { status: "IN_REVIEW", reviewRequestedAt: new Date() },
    });
    if (count === 0) {
      throw new DomainError("INVALID_STATE");
    }
    return player;
  });

const applyResult = (
  db: Db,
  description: ProfileDescription,
  isDemo: boolean,
  result: CheckResult,
) =>
  db.$transaction(async (tx) => {
    const now = new Date();
    const checked = {
      checkDecision: result.decision,
      checkCategories: result.categories,
      checkReason: result.reason,
      checkDueAt: null,
    };
    const data: Prisma.ProfileDescriptionUpdateManyMutationInput =
      result.decision === "ALLOW"
        ? { ...checked, status: "APPROVED", decidedAt: now }
        : result.decision === "REJECT"
          ? {
              ...checked,
              status: "REJECTED",
              rejectedCategory: result.categories[0] ?? "OTHER",
              decidedAt: now,
            }
          : // SR-PRIV-18: the demo world never reaches the admin; it waits for the nightly reset.
            { ...checked, status: isDemo ? "PENDING" : "IN_REVIEW" };
    // The job re-reads the row: the player may have changed the text since it was picked.
    const { count } = await tx.profileDescription.updateMany({
      where: { id: description.id, status: "PENDING" },
      data,
    });
    if (count === 1 && result.decision === "ALLOW") {
      await tx.player.update({
        where: { id: description.playerId },
        data: { bio: description.text },
      });
    }
    if (count === 1 && result.decision === "REJECT") {
      await notify(tx, [
        {
          event: "DESCRIPTION_REJECTED",
          recipientId: description.playerId,
          descriptionId: description.id,
        },
      ]);
    }
  });

const postpone = (db: Db, description: ProfileDescription, isDemo: boolean) => {
  const attempts = description.checkAttempts + 1;
  const delay = RETRY_DELAYS_MS[attempts - 1];
  const isLastAttempt = attempts >= MAX_CHECK_ATTEMPTS || delay === undefined;
  return db.profileDescription.updateMany({
    where: { id: description.id, status: "PENDING" },
    data: isLastAttempt
      ? { checkAttempts: attempts, checkDueAt: null, ...(!isDemo && { status: "IN_REVIEW" }) }
      : { checkAttempts: attempts, checkDueAt: new Date(Date.now() + delay) },
  });
};

// SYS-05, D-105: every minute; content is never approved on an error.
export const checkDescriptions = async (
  db: Db,
  checker: ContentChecker | null,
  log: FastifyBaseLogger,
) => {
  const due = await db.profileDescription.findMany({
    where: { status: "PENDING", checkDueAt: { lte: new Date() } },
    include: { player: { select: { isDemo: true } } },
    orderBy: { createdAt: "asc" },
    take: BATCH_SIZE,
  });
  for (const { player, ...description } of due) {
    if (!checker) {
      await db.profileDescription.updateMany({
        where: { id: description.id, status: "PENDING" },
        data: { checkDueAt: null, ...(!player.isDemo && { status: "IN_REVIEW" }) },
      });
      continue;
    }
    try {
      await applyResult(
        db,
        description,
        player.isDemo,
        await checker.checkDescription(description.text),
      );
    } catch (error) {
      // Never the text itself (SR-DATA-02).
      log.warn(
        { descriptionId: description.id, error: error instanceof Error ? error.name : "unknown" },
        "description check failed",
      );
      await postpone(db, description, player.isDemo);
    }
  }
  return due.length;
};

// ─── Admin (ADM-09) ───────────────────────────────────────────────────────────

export type ContentFilter = "TO_REVIEW" | "REJECTED_BY_MODEL" | "APPROVED_BY_MODEL";

const realPlayer = { isDemo: false, deletedAt: null };

// The same conditions fit descriptions and photos.
export const contentWhere = (
  filter: ContentFilter,
): Prisma.ProfileDescriptionWhereInput & Prisma.ProfilePhotoWhereInput => {
  const recent = { gt: new Date(Date.now() - DECISION_DAYS * DAY_MS) };
  switch (filter) {
    case "TO_REVIEW": {
      return { status: "IN_REVIEW", player: realPlayer };
    }
    case "REJECTED_BY_MODEL": {
      return { status: "REJECTED", reviewedById: null, decidedAt: recent, player: realPlayer };
    }
    case "APPROVED_BY_MODEL": {
      return { status: "APPROVED", reviewedById: null, decidedAt: recent, player: realPlayer };
    }
  }
};

export const descriptionsToReviewCount = (db: Db) =>
  db.profileDescription.count({ where: contentWhere("TO_REVIEW") });

// Only the player's newest description, in the queue or decided by the model in the last 30 days.
const decidable = async (tx: Tx, id: string, statuses: ContentStatus[]) => {
  const description = await tx.profileDescription.findUnique({
    where: { id },
    include: { player: true },
  });
  const recent = Date.now() - DECISION_DAYS * DAY_MS;
  const isModelDecision =
    description?.reviewedById === null && (description.decidedAt?.getTime() ?? 0) > recent;
  if (
    !description ||
    description.player.isDemo ||
    description.player.deletedAt ||
    !(
      description.status === "IN_REVIEW" ||
      (statuses.includes(description.status) && isModelDecision)
    ) ||
    (await newestOf(tx, description.playerId))?.id !== id
  ) {
    throw new DomainError("NOT_FOUND");
  }
  return description;
};

export const approveDescription = (db: Db, adminId: string, id: string) =>
  db.$transaction(async (tx) => {
    const description = await decidable(tx, id, ["REJECTED"]);
    const now = new Date();
    await tx.profileDescription.update({
      where: { id },
      data: {
        status: "APPROVED",
        rejectedCategory: null,
        rejectionMessage: null,
        decidedAt: now,
        reviewedAt: now,
        reviewedById: adminId,
      },
    });
    await tx.player.update({
      where: { id: description.playerId },
      data: { bio: description.text },
    });
    await logAction(tx, {
      adminId,
      action: "DESCRIPTION_APPROVED",
      targetPlayerId: description.playerId,
    });
    // The owner is told only when they were waiting for it: they asked, or had a rejection.
    if (description.reviewRequestedAt || description.status === "REJECTED") {
      await notify(tx, [
        { event: "DESCRIPTION_APPROVED", recipientId: description.playerId, descriptionId: id },
      ]);
    }
    return true;
  });

export const rejectDescription = (
  db: Db,
  adminId: string,
  id: string,
  { category, message }: RejectContentInput,
) =>
  db.$transaction(async (tx) => {
    const description = await decidable(tx, id, ["APPROVED"]);
    const now = new Date();
    await tx.profileDescription.update({
      where: { id },
      data: {
        status: "REJECTED",
        rejectedCategory: category,
        rejectionMessage: message ?? null,
        decidedAt: now,
        reviewedAt: now,
        reviewedById: adminId,
      },
    });
    // Also a description shown before the check existed, or one the model approved.
    if (description.player.bio === description.text) {
      await tx.player.update({ where: { id: description.playerId }, data: { bio: null } });
    }
    await logAction(tx, {
      adminId,
      action: "DESCRIPTION_REJECTED",
      targetPlayerId: description.playerId,
    });
    // A second notification for the same version, after the model's: the admin's decision.
    await notify(tx, [
      {
        event: "DESCRIPTION_REJECTED",
        recipientId: description.playerId,
        descriptionId: id,
        round: "admin",
      },
    ]);
    return true;
  });

// D-105: run once by hand after the check is turned on; nothing is hidden until the admin decides.
export const checkExistingDescriptions = async (db: Db, checker: ContentChecker) => {
  const players = await db.player.findMany({
    where: { bio: { not: null }, isDemo: false, deletedAt: null, descriptions: { none: {} } },
    select: { id: true, bio: true },
  });
  let flagged = 0;
  let failed = 0;
  for (const { id, bio } of players) {
    if (!bio) {
      continue;
    }
    try {
      const result = await checker.checkDescription(bio);
      if (result.decision !== "ALLOW") {
        await db.profileDescription.create({
          data: {
            playerId: id,
            text: bio,
            status: "IN_REVIEW",
            checkDecision: result.decision,
            checkCategories: result.categories,
            checkReason: result.reason,
            checkAttempts: 1,
          },
        });
        flagged += 1;
      }
    } catch {
      failed += 1;
    }
  }
  return { checked: players.length, flagged, failed };
};

// Retention (D-105): decisions older than 30 days; the approved text stays in `Player.bio`.
export const deleteOldDescriptions = async (db: Db) => {
  const { count } = await db.profileDescription.deleteMany({
    where: { decidedAt: { lt: new Date(Date.now() - DECISION_DAYS * DAY_MS) } },
  });
  return count;
};
