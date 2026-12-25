import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

import { startApp, type TestApp } from "../test/harness.js";
import { MemoryEmailSender } from "./email/email.js";
import {
  CHECK_DESCRIPTIONS,
  CHECK_PHOTOS,
  DELETE_INACTIVE_CONVERSATIONS,
  DELETE_OLD_ADMIN_ACTIONS,
  DELETE_OLD_DEMO_EVENTS,
  DELETE_OLD_DESCRIPTIONS,
  DELETE_OLD_NOTIFICATIONS,
  DELETE_OLD_PHOTO_FILES,
  DELETE_OLD_RATE_LIMITS,
  DELIVER_NOTIFICATIONS,
  EVERY_MINUTE_CRON,
  EXPIRE_INVITATIONS,
  HOURLY_CRON,
  NOTIFY_ADMINS_OF_REPORTS,
  REMIND_OF_GAMES,
  REQUEST_RATINGS,
  RETENTION_CRON,
  RETRY_PHOTO_FILE_REMOVALS,
  SLOT_ENDS_CRON,
  SLOT_STARTS_CRON,
  startJobs,
} from "./jobs.js";

let t: TestApp;

beforeAll(async () => {
  t = await startApp();
});

afterAll(async () => {
  await t.app.close();
});

describe("background jobs (D-080)", () => {
  it("expires invitations when slots can start: on the step, 6:00–23:30 Warsaw time", () => {
    expect(SLOT_STARTS_CRON).toBe("0,30 6-23 * * *");
  });

  it("requests ratings when slots can end: on the step, at any hour", () => {
    expect(SLOT_ENDS_CRON).toBe("0,30 * * * *");
  });

  it("schedules the expiry and the retention in the pg-boss schema and stops cleanly", async () => {
    const stopJobs = await startJobs(
      inject("databaseUrl"),
      t.db,
      t.app.log,
      new MemoryEmailSender(),
      "https://pogramy.app",
      undefined,
      t.storage,
      null,
    );
    try {
      const schedules = await t.db.$queryRaw<{ name: string; cron: string; timezone: string }[]>`
        SELECT name, cron, timezone FROM pgboss.schedule ORDER BY name`;
      expect(schedules).toEqual([
        { name: CHECK_DESCRIPTIONS, cron: EVERY_MINUTE_CRON, timezone: "Europe/Warsaw" },
        { name: CHECK_PHOTOS, cron: EVERY_MINUTE_CRON, timezone: "Europe/Warsaw" },
        { name: DELETE_INACTIVE_CONVERSATIONS, cron: RETENTION_CRON, timezone: "Europe/Warsaw" },
        { name: DELETE_OLD_ADMIN_ACTIONS, cron: RETENTION_CRON, timezone: "Europe/Warsaw" },
        { name: DELETE_OLD_DEMO_EVENTS, cron: RETENTION_CRON, timezone: "Europe/Warsaw" },
        { name: DELETE_OLD_DESCRIPTIONS, cron: RETENTION_CRON, timezone: "Europe/Warsaw" },
        { name: DELETE_OLD_NOTIFICATIONS, cron: RETENTION_CRON, timezone: "Europe/Warsaw" },
        { name: DELETE_OLD_PHOTO_FILES, cron: RETENTION_CRON, timezone: "Europe/Warsaw" },
        { name: DELETE_OLD_RATE_LIMITS, cron: RETENTION_CRON, timezone: "Europe/Warsaw" },
        { name: DELIVER_NOTIFICATIONS, cron: EVERY_MINUTE_CRON, timezone: "Europe/Warsaw" },
        { name: EXPIRE_INVITATIONS, cron: SLOT_STARTS_CRON, timezone: "Europe/Warsaw" },
        { name: NOTIFY_ADMINS_OF_REPORTS, cron: HOURLY_CRON, timezone: "Europe/Warsaw" },
        { name: REMIND_OF_GAMES, cron: SLOT_ENDS_CRON, timezone: "Europe/Warsaw" },
        { name: REQUEST_RATINGS, cron: SLOT_ENDS_CRON, timezone: "Europe/Warsaw" },
        { name: RETRY_PHOTO_FILE_REMOVALS, cron: HOURLY_CRON, timezone: "Europe/Warsaw" },
      ]);
    } finally {
      await stopJobs();
    }
  });
});
