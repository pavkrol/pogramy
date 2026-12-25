import type { RejectContentInput } from "@pogramy/validation";
import type { FastifyBaseLogger } from "fastify";

import { logAction } from "../admin/log.js";
import type { Db } from "../db.js";
import type { ContentStatus, Prisma, ProfilePhoto } from "../generated/prisma/client.js";
import { DomainError } from "../graphql/errors.js";
import { notify } from "../notifications/service.js";
import { largeFileOf, queuePhotoFileRemoval, removePhotoFiles } from "../photos/service.js";
import type { Storage } from "../storage/storage.js";
import type { CheckResult, ContentChecker } from "./checker.js";
import {
  BATCH_SIZE,
  contentWhere,
  DAY_MS,
  DECISION_DAYS,
  MAX_CHECK_ATTEMPTS,
  RETRY_DELAYS_MS,
} from "./descriptions.js";

type Tx = Prisma.TransactionClient;

export const canRequestPhotoReview = (photo: ProfilePhoto) =>
  photo.status === "REJECTED" &&
  photo.key !== null &&
  photo.reviewedById === null &&
  photo.reviewRequestedAt === null;

// PRO-05, D-105: once per photo, only for the model's rejection while its files are kept.
export const requestPhotoReview = (db: Db, playerId: string) =>
  db.$transaction(async (tx) => {
    const player = await tx.player.findUniqueOrThrow({ where: { id: playerId } });
    if (player.isDemo) {
      throw new DomainError("FORBIDDEN");
    }
    const newest = await tx.profilePhoto.findFirst({
      where: { playerId, status: { not: "APPROVED" } },
      orderBy: { createdAt: "desc" },
    });
    if (!newest || !canRequestPhotoReview(newest)) {
      throw new DomainError("INVALID_STATE");
    }
    // A new upload or the retention job may have changed the photo since it was read.
    const { count } = await tx.profilePhoto.updateMany({
      where: { id: newest.id, status: "REJECTED", key: { not: null }, reviewRequestedAt: null },
      data: { status: "IN_REVIEW", reviewRequestedAt: new Date() },
    });
    if (count === 0) {
      throw new DomainError("INVALID_STATE");
    }
    return player;
  });

// The approved photo goes, with its files once the transaction commits (D-108).
const replaceApproved = async (tx: Tx, playerId: string) => {
  const replaced = await tx.profilePhoto.findMany({ where: { playerId, status: "APPROVED" } });
  await tx.profilePhoto.deleteMany({ where: { id: { in: replaced.map((photo) => photo.id) } } });
  const keys = replaced.map((photo) => photo.key);
  await queuePhotoFileRemoval(tx, keys);
  return keys;
};

const applyResult = async (
  db: Db,
  storage: Storage,
  photo: ProfilePhoto,
  isDemo: boolean,
  result: CheckResult,
) => {
  const replacedKeys = await db.$transaction(async (tx) => {
    // The job re-reads the row: the player may have uploaded another photo since it was picked.
    const current = await tx.profilePhoto.findFirst({ where: { id: photo.id, status: "PENDING" } });
    if (!current) {
      return [];
    }
    const now = new Date();
    const checked = {
      checkDecision: result.decision,
      checkCategories: result.categories,
      checkReason: result.reason,
      checkDueAt: null,
    };
    if (result.decision === "ALLOW") {
      const keys = await replaceApproved(tx, photo.playerId);
      await tx.profilePhoto.update({
        where: { id: photo.id },
        data: { ...checked, status: "APPROVED", decidedAt: now },
      });
      return keys;
    }
    if (result.decision === "REJECT") {
      // The files stay for a review request (PRO-05) until the retention job.
      await tx.profilePhoto.update({
        where: { id: photo.id },
        data: {
          ...checked,
          status: "REJECTED",
          rejectedCategory: result.categories[0] ?? "OTHER",
          decidedAt: now,
        },
      });
      await notify(tx, [
        { event: "PHOTO_REJECTED", recipientId: photo.playerId, photoId: photo.id },
      ]);
      return [];
    }
    // SR-PRIV-18: the demo world never reaches the admin.
    await tx.profilePhoto.update({
      where: { id: photo.id },
      data: { ...checked, status: isDemo ? "PENDING" : "IN_REVIEW" },
    });
    return [];
  });
  await removePhotoFiles(db, storage, replacedKeys);
};

const postpone = (db: Db, photo: ProfilePhoto, isDemo: boolean) => {
  const attempts = photo.checkAttempts + 1;
  const delay = RETRY_DELAYS_MS[attempts - 1];
  const isLastAttempt = attempts >= MAX_CHECK_ATTEMPTS || delay === undefined;
  return db.profilePhoto.updateMany({
    where: { id: photo.id, status: "PENDING" },
    data: isLastAttempt
      ? { checkAttempts: attempts, checkDueAt: null, ...(!isDemo && { status: "IN_REVIEW" }) }
      : { checkAttempts: attempts, checkDueAt: new Date(Date.now() + delay) },
  });
};

// SYS-05, D-105: every minute, with the descriptions; a photo is never approved on an error.
export const checkPhotos = async (
  db: Db,
  storage: Storage,
  checker: ContentChecker | null,
  log: FastifyBaseLogger,
) => {
  const due = await db.profilePhoto.findMany({
    where: { status: "PENDING", checkDueAt: { lte: new Date() } },
    include: { player: { select: { isDemo: true } } },
    orderBy: { createdAt: "asc" },
    take: BATCH_SIZE,
  });
  for (const { player, ...photo } of due) {
    if (!checker || !photo.key) {
      await db.profilePhoto.updateMany({
        where: { id: photo.id, status: "PENDING" },
        data: { checkDueAt: null, ...(!player.isDemo && { status: "IN_REVIEW" }) },
      });
      continue;
    }
    try {
      const image = await storage.get(largeFileOf(photo.key));
      await applyResult(db, storage, photo, player.isDemo, await checker.checkPhoto(image));
    } catch (error) {
      log.warn(
        { photoId: photo.id, error: error instanceof Error ? error.name : "unknown" },
        "photo check failed",
      );
      await postpone(db, photo, player.isDemo);
    }
  }
  return due.length;
};

// ─── Admin (ADM-09) ───────────────────────────────────────────────────────────

// In the queue, or decided by the model in the last 30 days; a rejected photo only while it has files.
const decidable = async (tx: Tx, id: string, statuses: ContentStatus[]) => {
  const photo = await tx.profilePhoto.findUnique({ where: { id }, include: { player: true } });
  const recent = Date.now() - DECISION_DAYS * DAY_MS;
  const isModelDecision =
    photo?.reviewedById === null && (photo.decidedAt?.getTime() ?? 0) > recent;
  if (
    !photo?.key ||
    photo.player.isDemo ||
    photo.player.deletedAt ||
    !(photo.status === "IN_REVIEW" || (statuses.includes(photo.status) && isModelDecision))
  ) {
    throw new DomainError("NOT_FOUND");
  }
  return photo;
};

export const approvePhoto = async (db: Db, storage: Storage, adminId: string, id: string) => {
  const replacedKeys = await db.$transaction(async (tx) => {
    const photo = await decidable(tx, id, ["REJECTED"]);
    const keys = await replaceApproved(tx, photo.playerId);
    const now = new Date();
    await tx.profilePhoto.update({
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
    await logAction(tx, { adminId, action: "PHOTO_APPROVED", targetPlayerId: photo.playerId });
    // The owner is told only when they were waiting for it: they asked, or had a rejection.
    if (photo.reviewRequestedAt || photo.status === "REJECTED") {
      await notify(tx, [{ event: "PHOTO_APPROVED", recipientId: photo.playerId, photoId: id }]);
    }
    return keys;
  });
  await removePhotoFiles(db, storage, replacedKeys);
  return true;
};

// The files go at once, also of a photo the model approved and others already see.
export const rejectPhoto = async (
  db: Db,
  storage: Storage,
  adminId: string,
  id: string,
  { category, message }: RejectContentInput,
) => {
  const key = await db.$transaction(async (tx) => {
    const photo = await decidable(tx, id, ["APPROVED"]);
    const now = new Date();
    await tx.profilePhoto.update({
      where: { id },
      data: {
        status: "REJECTED",
        key: null,
        rejectedCategory: category,
        rejectionMessage: message ?? null,
        decidedAt: now,
        reviewedAt: now,
        reviewedById: adminId,
      },
    });
    await queuePhotoFileRemoval(tx, [photo.key]);
    await logAction(tx, { adminId, action: "PHOTO_REJECTED", targetPlayerId: photo.playerId });
    // After a review request the model's rejection already notified once for this photo.
    await notify(tx, [
      { event: "PHOTO_REJECTED", recipientId: photo.playerId, photoId: id, round: "admin" },
    ]);
    return photo.key;
  });
  await removePhotoFiles(db, storage, [key]);
  return true;
};

// Retention (D-105, SR-DATA-16): the model's rejections keep their files for 30 days.
export const deleteOldRejectedPhotoFiles = async (db: Db, storage: Storage) => {
  const old = await db.profilePhoto.findMany({
    where: {
      status: "REJECTED",
      key: { not: null },
      decidedAt: { lt: new Date(Date.now() - DECISION_DAYS * DAY_MS) },
    },
  });
  let cleared = 0;
  for (const { id, key } of old) {
    const isCleared = await db.$transaction(async (tx) => {
      // The owner may have asked for a review since the photo was picked.
      const { count } = await tx.profilePhoto.updateMany({
        where: { id, key, status: "REJECTED" },
        data: { key: null },
      });
      if (count === 1) {
        await queuePhotoFileRemoval(tx, [key]);
      }
      return count === 1;
    });
    if (isCleared) {
      cleared += 1;
      await removePhotoFiles(db, storage, [key]);
    }
  }
  return cleared;
};

export const photosToReviewCount = (db: Db) =>
  db.profilePhoto.count({ where: contentWhere("TO_REVIEW") });
