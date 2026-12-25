import { randomUUID } from "node:crypto";

import sharp from "sharp";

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
// D-105: the model sees the file other players see.
export const largeFileOf = (key: string) => fileOf(key, SIZES.large);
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

const isKey = (key: string | null): key is string => key !== null;

// D-117: called in the transaction that drops the keys, so a failed removal is never forgotten.
export const queuePhotoFileRemoval = async (tx: Tx | Db, keys: readonly (string | null)[]) => {
  await tx.photoFileRemoval.createMany({
    data: keys.filter(isKey).map((key) => ({ key })),
    skipDuplicates: true,
  });
};

const removeQueuedFiles = async (db: Db, storage: Storage, key: string) => {
  try {
    await storage.remove(filesOf([key]));
    await db.photoFileRemoval.deleteMany({ where: { key } });
    return true;
  } catch {
    return false;
  }
};

// Called after the commit; the hourly job tries again and logs what still fails.
export const removePhotoFiles = async (
  db: Db,
  storage: Storage,
  keys: readonly (string | null)[],
) => {
  await Promise.all(keys.filter(isKey).map((key) => removeQueuedFiles(db, storage, key)));
};

export const retryPhotoFileRemovals = async (db: Db, storage: Storage) => {
  const queued = await db.photoFileRemoval.findMany({ orderBy: { createdAt: "asc" } });
  let failed = 0;
  for (const { key } of queued) {
    if (!(await removeQueuedFiles(db, storage, key))) {
      failed += 1;
    }
  }
  return { removed: queued.length - failed, failed };
};

// PRO-05: a new photo replaces the one still waiting and clears a rejection; the approved one stays until then.
export const uploadPhoto = async (db: Db, storage: Storage, playerId: string, input: Buffer) => {
  const files = await resized(input, ACCEPTED_FORMATS);
  const key = `photos/${randomUUID()}`;
  let replacedKeys: (string | null)[];
  try {
    await putPhoto(storage, key, files);
    replacedKeys = await db.$transaction(async (tx) => {
      const old = await tx.profilePhoto.findMany({
        where: { playerId, status: { in: NOT_APPROVED } },
      });
      await tx.profilePhoto.deleteMany({ where: { id: { in: old.map((photo) => photo.id) } } });
      // D-105: the check job asks the model first.
      await tx.profilePhoto.create({ data: { playerId, key, checkDueAt: new Date() } });
      const keys = old.map((photo) => photo.key);
      await queuePhotoFileRemoval(tx, keys);
      return keys;
    });
  } catch (error) {
    // The upload's own error matters more than a failed clean-up.
    await queuePhotoFileRemoval(db, [key]).catch(() => undefined);
    await removePhotoFiles(db, storage, [key]);
    throw error;
  }
  await removePhotoFiles(db, storage, replacedKeys);
};

// Returns the storage keys to remove once the transaction commits.
export const deletePhotosOf = async (tx: Tx, playerId: string) => {
  const photos = await tx.profilePhoto.findMany({ where: { playerId } });
  await tx.profilePhoto.deleteMany({ where: { playerId } });
  const keys = photos.map((photo) => photo.key);
  await queuePhotoFileRemoval(tx, keys);
  return keys;
};

export const removeProfilePhoto = async (db: Db, storage: Storage, playerId: string) => {
  const keys = await db.$transaction((tx) => deletePhotosOf(tx, playerId));
  await removePhotoFiles(db, storage, keys);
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

// D-106: the demo players' illustrations, approved from the start.
export const putDemoPhoto = async (storage: Storage, key: string, svg: Buffer) => {
  await putPhoto(storage, key, await resized(svg, null));
};
