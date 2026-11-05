import { describe, expect, it } from "vitest";

import { formatDateTime, formatEventTime } from "./event-time";

// 2026-11-05 10:00 in Warsaw.
const now = new Date("2026-11-05T09:00:00.000Z");
const label = (instant: string) => formatEventTime(instant, now).label;

describe("formatEventTime (D-087)", () => {
  it("shows recent events relative to now", () => {
    expect(label("2026-11-05T08:59:30.000Z")).toBe("przed chwilą");
    expect(label("2026-11-05T08:48:00.000Z")).toBe("12 min temu");
    expect(label("2026-11-05T06:30:00.000Z")).toBe("2 godz. temu");
  });

  it("names yesterday with the hour, then switches to the date", () => {
    expect(label("2026-11-04T20:05:00.000Z")).toBe("wczoraj, 21:05");
    expect(label("2026-11-03T08:01:00.000Z")).toBe("2026-11-03 09:01");
  });

  it("counts days in Warsaw, not by 24 hours", () => {
    const afterMidnight = new Date("2026-11-04T23:30:00.000Z");
    expect(formatEventTime("2026-11-04T21:30:00.000Z", afterMidnight).label).toBe("wczoraj, 22:30");
  });

  it("always offers the full date", () => {
    expect(formatEventTime("2026-11-05T08:48:00.000Z", now)).toEqual({
      label: "12 min temu",
      full: "2026-11-05 09:48",
      isRelative: true,
    });
    expect(formatDateTime("2026-07-01T06:05:00.000Z")).toBe("2026-07-01 08:05");
  });
});
