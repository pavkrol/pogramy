import { randomUUID } from "node:crypto";

import type { AdminListInput } from "@pogramy/validation";
import sharp from "sharp";

import { logAction } from "../admin/log.js";
import type { Db } from "../db.js";
import type { ContentStatus, Prisma } from "../generated/prisma/client.js";
import { DomainError } from "../graphql/errors.js";
import type { Storage } from "../storage/storage.js";

type Tx = Prisma.TransactionClient;

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_INPUT_PIXELS = 40_000_000;
const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp"]);
const SIZES = { large: 512, small: 128 } as const;
const WEBP = "image/webp";
const NOT_APPROVED: ContentStatus[] = ["PENDING", "IN_REVIEW", "REJECTED"];

const fileOf = (key: string, size: number) => `${key}/${size}.webp`;
const filesOf = (keys: readonly (string | null)[]) =>
  keys.flatMap((key) => (key ? [fileOf(key, SIZES.large), fileOf(key, SIZES.small)] : []));

// SR-API-12: decoded and drawn again, so only pixels remain; EXIF (GPS included) is left behind.
const resized = async (input: Buffer | Uint8Array, formats: ReadonlySet<string> | null) => {
  const image = sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" });
  const metadata = await image.metadata().catch(() => null);
  if (!metadata || (formats && !formats.has(metadata.format))) {
    throw new DomainError("VALIDATION_FAILED", "Unsupported image", {
      fields: [{ path: "photo", message: "To nie jest zdjęcie JPEG, PNG ani WebP" }],
    });
  }
  const square = image.rotate();
  const [large, small] = await Promise.all(
    [SIZES.large, SIZES.small].map((size) =>
      square
        .clone()
        .resize(size, size, { fit: "cover", position: "centre" })
        .webp({ quality: 82 })
        .toBuffer(),
    ),
  );
  if (!large || !small) {
    throw new Error("Resizing failed");
  }
  return { large, small };
};

const putPhoto = async (storage: Storage, key: string, files: { large: Buffer; small: Buffer }) => {
  await storage.put(fileOf(key, SIZES.large), files.large, WEBP);
  await storage.put(fileOf(key, SIZES.small), files.small, WEBP);
};

export const photoOf = async (storage: Storage, key: string) => {
  const [url, thumbnailUrl] = await Promise.all([
    storage.urlFor(fileOf(key, SIZES.large)),
    storage.urlFor(fileOf(key, SIZES.small)),
  ]);
  return { url, thumbnailUrl };
};

// PRO-05: a new photo replaces the one still waiting and clears a rejection; the approved one stays until then.
export const uploadPhoto = async (db: Db, storage: Storage, playerId: string, input: Buffer) => {
  const files = await resized(input, ACCEPTED_FORMATS);
  const key = `photos/${randomUUID()}`;
  await putPhoto(storage, key, files);
  try {
    const replaced = await db.$transaction(async (tx) => {
      const old = await tx.profilePhoto.findMany({
        where: { playerId, status: { in: NOT_APPROVED } },
      });
      await tx.profilePhoto.deleteMany({ where: { id: { in: old.map((photo) => photo.id) } } });
      // D-105: the admin checks every photo until the model does.
      await tx.profilePhoto.create({ data: { playerId, key, status: "IN_REVIEW" } });
      return old;
    });
    await storage.remove(filesOf(replaced.map((photo) => photo.key)));
  } catch (error) {
    await storage.remove(filesOf([key]));
    throw error;
  }
};

// Returns the storage keys to remove once the transaction commits.
export const deletePhotosOf = async (tx: Tx, playerId: string) => {
  const photos = await tx.profilePhoto.findMany({ where: { playerId } });
  await tx.profilePhoto.deleteMany({ where: { playerId } });
  return photos.map((photo) => photo.key);
};

export const removePhotoFiles = (storage: Storage, keys: readonly (string | null)[]) =>
  storage.remove(filesOf(keys));

export const removeProfilePhoto = async (db: Db, storage: Storage, playerId: string) => {
  const keys = await db.$transaction((tx) => deletePhotosOf(tx, playerId));
  await removePhotoFiles(storage, keys);
};

export const approvedPhotoKeys = async (db: Db, playerIds: readonly string[]) => {
  const photos = await db.profilePhoto.findMany({
    where: { playerId: { in: [...playerIds] }, status: "APPROVED" },
  });
  return playerIds.map((id) => photos.find((photo) => photo.playerId === id)?.key ?? null);
};

export const photoReviewOf = (db: Db, playerId: string) =>
  db.profilePhoto.findFirst({
    where: { playerId, status: { in: NOT_APPROVED } },
    orderBy: { createdAt: "desc" },
  });

// D-106: the demo world's photos never reach the admin.
const waiting = { status: "IN_REVIEW" as const, player: { isDemo: false, deletedAt: null } };

export const pendingPhotoCount = (db: Db) => db.profilePhoto.count({ where: waiting });

export type AdminPhotoView = Prisma.ProfilePhotoGetPayload<{ include: { player: true } }>;

// ADM-09: oldest first, so nobody waits longest.
export const listPendingPhotos = async (db: Db, { page, pageSize }: AdminListInput) => {
  const [items, total] = await Promise.all([
    db.profilePhoto.findMany({
      where: waiting,
      include: { player: true },
      orderBy: { createdAt: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    pendingPhotoCount(db),
  ]);
  return { items, total };
};

const pendingPhoto = async (tx: Tx, id: string) => {
  const photo = await tx.profilePhoto.findFirst({ where: { id, ...waiting } });
  if (!photo) {
    throw new DomainError("NOT_FOUND");
  }
  return photo;
};

export const approvePhoto = async (db: Db, storage: Storage, adminId: string, id: string) => {
  const replacedKeys = await db.$transaction(async (tx) => {
    const photo = await pendingPhoto(tx, id);
    const replaced = await tx.profilePhoto.findMany({
      where: { playerId: photo.playerId, status: "APPROVED" },
    });
    await tx.profilePhoto.deleteMany({ where: { id: { in: replaced.map((old) => old.id) } } });
    await tx.profilePhoto.update({
      where: { id },
      data: { status: "APPROVED", reviewedAt: new Date(), reviewedById: adminId },
    });
    await logAction(tx, { adminId, action: "PHOTO_APPROVED", targetPlayerId: photo.playerId });
    return replaced.map((old) => old.key);
  });
  await removePhotoFiles(storage, replacedKeys);
  return true;
};

export const rejectPhoto = async (db: Db, storage: Storage, adminId: string, id: string) => {
  const key = await db.$transaction(async (tx) => {
    const photo = await pendingPhoto(tx, id);
    await tx.profilePhoto.update({
      where: { id },
      data: { status: "REJECTED", key: null, reviewedAt: new Date(), reviewedById: adminId },
    });
    await logAction(tx, { adminId, action: "PHOTO_REJECTED", targetPlayerId: photo.playerId });
    return photo.key;
  });
  await removePhotoFiles(storage, [key]);
  return true;
};

// D-106: the demo players' illustrations, approved from the start.
export const putDemoPhoto = async (storage: Storage, key: string, svg: Buffer) => {
  await putPhoto(storage, key, await resized(svg, null));
};
