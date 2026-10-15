import { describe, expect, it } from "vitest";

import { warsawInstant, warsawNow } from "./time.js";

describe("warsawInstant", () => {
  it("uses UTC+2 in summer", () => {
    expect(warsawInstant("2026-07-10", 18 * 60).toISOString()).toBe("2026-07-10T16:00:00.000Z");
  });

  it("uses UTC+1 in winter", () => {
    expect(warsawInstant("2026-12-10", 18 * 60).toISOString()).toBe("2026-12-10T17:00:00.000Z");
  });

  it("handles the day the clocks go back", () => {
    expect(warsawInstant("2026-10-25", 18 * 60).toISOString()).toBe("2026-10-25T17:00:00.000Z");
  });

  it("treats 24:00 as midnight of the next day", () => {
    expect(warsawInstant("2026-07-10", 24 * 60).toISOString()).toBe("2026-07-10T22:00:00.000Z");
  });
});

describe("warsawNow", () => {
  it("returns the local date and minute", () => {
    expect(warsawNow(new Date("2026-07-10T21:30:00Z"))).toEqual({
      date: "2026-07-10",
      minute: 23 * 60 + 30,
    });
  });

  it("moves to the next day after local midnight", () => {
    expect(warsawNow(new Date("2026-07-10T22:15:00Z"))).toEqual({
      date: "2026-07-11",
      minute: 15,
    });
  });
});
