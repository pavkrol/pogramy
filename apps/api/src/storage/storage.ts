import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";

import { AwsClient } from "aws4fetch";

import type { Env } from "../env.js";

export interface Storage {
  put: (key: string, body: Uint8Array, contentType: string) => Promise<void>;
  get: (key: string) => Promise<Buffer>;
  remove: (keys: readonly string[]) => Promise<void>;
  // A link the browser can load; may expire, so it is made per request.
  urlFor: (key: string, now?: Date) => Promise<string>;
}

const DAY_S = 24 * 60 * 60;

// The same link for the whole UTC day lets the browser cache it; it stays valid until the next day ends.
const dayStart = (now: Date) => `${now.toISOString().slice(0, 10).replaceAll("-", "")}T000000Z`;

export const r2Endpoint = (accountId: string, jurisdiction?: string) =>
  `https://${accountId}.${jurisdiction ? `${jurisdiction}.` : ""}r2.cloudflarestorage.com`;

export const createR2Storage = (
  endpoint: string,
  accessKeyId: string,
  secretAccessKey: string,
  bucket: string,
): Storage => {
  const client = new AwsClient({ accessKeyId, secretAccessKey, service: "s3", region: "auto" });
  const objectUrl = (key: string) =>
    `${endpoint}/${bucket}/${key.split("/").map(encodeURIComponent).join("/")}`;
  const check = (response: Response, action: string) => {
    if (!response.ok) {
      throw new Error(`R2 ${action} failed: HTTP ${response.status}`);
    }
  };
  return {
    put: async (key, body, contentType) => {
      check(
        await client.fetch(objectUrl(key), {
          method: "PUT",
          // A copy on its own ArrayBuffer, the only kind fetch takes as a body.
          body: Uint8Array.from(body),
          headers: { "content-type": contentType, "cache-control": "private, max-age=86400" },
        }),
        "upload",
      );
    },
    get: async (key) => {
      const response = await client.fetch(objectUrl(key));
      check(response, "download");
      return Buffer.from(await response.arrayBuffer());
    },
    remove: async (keys) => {
      for (const key of keys) {
        const response = await client.fetch(objectUrl(key), { method: "DELETE" });
        if (response.status !== 404) {
          check(response, "delete");
        }
      }
    },
    urlFor: async (key, now = new Date()) => {
      const url = new URL(objectUrl(key));
      url.searchParams.set("X-Amz-Expires", String(2 * DAY_S));
      const signed = await client.sign(url.toString(), {
        method: "GET",
        aws: { signQuery: true, datetime: dayStart(now), allHeaders: false },
      });
      return signed.url;
    },
  };
};

export const FILES_PATH = "/api/files";

const diskPath = (root: string, key: string) => {
  const base = resolve(root);
  const path = resolve(base, key);
  if (!path.startsWith(base + sep)) {
    throw new Error("Storage key outside the storage folder");
  }
  return path;
};

export const readDiskFile = (root: string, key: string) => readFile(diskPath(root, key));

// Development only: files on disk, served by the API (app.ts).
export const createDiskStorage = (root: string, apiUrl: string): Storage => {
  const pathOf = (key: string) => diskPath(root, key);
  return {
    put: async (key, body) => {
      const path = pathOf(key);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, body);
    },
    get: (key) => readFile(pathOf(key)),
    remove: async (keys) => {
      await Promise.all(keys.map((key) => rm(pathOf(key), { force: true })));
    },
    urlFor: (key) => Promise.resolve(`${apiUrl}${FILES_PATH}/${key}`),
  };
};

export class MemoryStorage implements Storage {
  readonly files = new Map<string, { body: Uint8Array; contentType: string }>();

  put(key: string, body: Uint8Array, contentType: string) {
    this.files.set(key, { body, contentType });
    return Promise.resolve();
  }

  get(key: string) {
    const file = this.files.get(key);
    return file
      ? Promise.resolve(Buffer.from(file.body))
      : Promise.reject(new Error(`No file: ${key}`));
  }

  remove(keys: readonly string[]) {
    for (const key of keys) {
      this.files.delete(key);
    }
    return Promise.resolve();
  }

  urlFor(key: string) {
    return Promise.resolve(`memory://${key}`);
  }
}

export const DEV_STORAGE_ROOT = join(import.meta.dirname, "../../.storage");

export const createStorage = (env: Env): Storage => {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = env;
  if (R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET) {
    return createR2Storage(
      r2Endpoint(R2_ACCOUNT_ID, env.R2_JURISDICTION),
      R2_ACCESS_KEY_ID,
      R2_SECRET_ACCESS_KEY,
      R2_BUCKET,
    );
  }
  return env.NODE_ENV === "test"
    ? new MemoryStorage()
    : createDiskStorage(DEV_STORAGE_ROOT, env.API_URL);
};
