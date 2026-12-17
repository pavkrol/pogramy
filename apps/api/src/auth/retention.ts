import type { Db } from "../db.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// SR-DATA-14: the counters' keys hold the client IP; Better Auth's windows last at most a minute.
export const deleteOldRateLimits = async (db: Db, now = new Date()) =>
  (
    await db.rateLimit.deleteMany({
      where: { lastRequest: { lt: BigInt(now.getTime() - DAY_MS) } },
    })
  ).count;
