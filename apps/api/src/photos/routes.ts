import multipart from "@fastify/multipart";
import { fromNodeHeaders } from "better-auth/node";
import type { FastifyInstance } from "fastify";

import type { Auth } from "../auth/auth.js";
import type { Db } from "../db.js";
import type { Env } from "../env.js";
import { DomainError } from "../graphql/errors.js";
import { RateLimiter } from "../graphql/rate-limit.js";
import { DEV_STORAGE_ROOT, FILES_PATH, readDiskFile, type Storage } from "../storage/storage.js";
import { MAX_UPLOAD_BYTES, uploadPhoto } from "./service.js";

export const PHOTO_UPLOAD_PATH = "/api/profile/photo";

const DAY_MS = 24 * 60 * 60 * 1000;

interface PhotoRoutesOptions {
  auth: Auth;
  db: Db;
  env: Env;
  storage: Storage;
}

// Own plugin, so the multipart parser applies only here.
export const photoRoutes = async (
  app: FastifyInstance,
  { auth, db, env, storage }: PhotoRoutesOptions,
) => {
  await app.register(multipart, { limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 0 } });
  // SR-API-12: at most 5 new photos a day per player.
  const limiter = new RateLimiter();

  app.post(PHOTO_UPLOAD_PATH, async (request, reply) => {
    // SR-API-12: a form on another site cannot upload in the player's name.
    if (request.headers.origin !== env.WEB_URL) {
      return reply.code(403).send({ code: "FORBIDDEN" });
    }
    const session = await auth.api.getSession({ headers: fromNodeHeaders(request.headers) });
    const player = session?.user;
    if (!player || player.suspendedAt || player.deletedAt) {
      return reply.code(401).send({ code: "UNAUTHENTICATED" });
    }
    // D-113: visitors share the demo account, so its photo cannot change.
    if (player.isDemo) {
      return reply.code(403).send({ code: "FORBIDDEN" });
    }
    if (!limiter.tryTake([{ key: player.id, windows: [[5, DAY_MS]] }], 1)) {
      return reply.code(429).send({ code: "TOO_MANY_REQUESTS" });
    }
    const file = await request.file().catch(() => undefined);
    if (!file) {
      return reply.code(400).send({ code: "VALIDATION_FAILED" });
    }
    const body = await file.toBuffer().catch(() => undefined);
    if (!body || file.file.truncated) {
      return reply.code(413).send({ code: "PAYLOAD_TOO_LARGE" });
    }
    try {
      await uploadPhoto(db, storage, player.id, body);
    } catch (error) {
      if (error instanceof DomainError) {
        return reply.code(400).send({ code: error.extensions.code });
      }
      throw error;
    }
    return reply.code(204).send();
  });

  if (env.NODE_ENV === "development" && !env.R2_BUCKET) {
    app.get<{ Params: { "*": string } }>(`${FILES_PATH}/*`, async (request, reply) => {
      const key = request.params["*"];
      const body = await readDiskFile(DEV_STORAGE_ROOT, key).catch(() => undefined);
      if (!body) {
        return reply.code(404).send();
      }
      return reply.type("image/webp").header("cache-control", "private, max-age=86400").send(body);
    });
  }
};
