import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";

import { startApp, type TestApp } from "../test/harness.js";
import { EXPIRE_INVITATIONS, SLOT_STARTS_CRON, startJobs } from "./jobs.js";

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

  it("schedules the expiry in the pg-boss schema and stops cleanly", async () => {
    const stopJobs = await startJobs(inject("databaseUrl"), t.db, t.app.log);
    try {
      const schedules = await t.db.$queryRaw<{ name: string; cron: string; timezone: string }[]>`
        SELECT name, cron, timezone FROM pgboss.schedule`;
      expect(schedules).toEqual([
        { name: EXPIRE_INVITATIONS, cron: SLOT_STARTS_CRON, timezone: "Europe/Warsaw" },
      ]);
    } finally {
      await stopJobs();
    }
  });
});
