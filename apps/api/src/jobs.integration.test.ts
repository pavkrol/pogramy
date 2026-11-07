import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

import { startApp, type TestApp } from "../test/harness.js";
import { MemoryEmailSender } from "./email/email.js";
import {
  DELETE_INACTIVE_CONVERSATIONS,
  DELETE_OLD_ADMIN_ACTIONS,
  EXPIRE_INVITATIONS,
  HOURLY_CRON,
  NOTIFY_ADMINS_OF_REPORTS,
  REQUEST_RATINGS,
  RETENTION_CRON,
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
    );
    try {
      const schedules = await t.db.$queryRaw<{ name: string; cron: string; timezone: string }[]>`
        SELECT name, cron, timezone FROM pgboss.schedule ORDER BY name`;
      expect(schedules).toEqual([
        { name: DELETE_INACTIVE_CONVERSATIONS, cron: RETENTION_CRON, timezone: "Europe/Warsaw" },
        { name: DELETE_OLD_ADMIN_ACTIONS, cron: RETENTION_CRON, timezone: "Europe/Warsaw" },
        { name: EXPIRE_INVITATIONS, cron: SLOT_STARTS_CRON, timezone: "Europe/Warsaw" },
        { name: NOTIFY_ADMINS_OF_REPORTS, cron: HOURLY_CRON, timezone: "Europe/Warsaw" },
        { name: REQUEST_RATINGS, cron: SLOT_ENDS_CRON, timezone: "Europe/Warsaw" },
      ]);
    } finally {
      await stopJobs();
    }
  });
});
