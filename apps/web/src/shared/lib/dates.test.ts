import { describe, expect, it } from "vitest";

import { formatDayWithDate, nextDays, toIsoDate, toLocalDate, warsawToday } from "./dates";

describe("warsawToday", () => {
  it("uses the Warsaw date, not UTC", () => {
    expect(warsawToday(new Date("2026-09-26T22:30:00Z")).toISOString()).toBe(
      "2026-09-27T00:00:00.000Z",
    );
  });
});

describe("nextDays", () => {
  it("returns consecutive days across a month boundary", () => {
    const days = nextDays(6, new Date("2026-09-27T00:00:00Z"));

    expect(days.map(({ weekday, day }) => `${weekday} ${day}`)).toEqual([
      "nd 27",
      "pn 28",
      "wt 29",
      "śr 30",
      "czw 1",
      "pt 2",
    ]);
  });
});

describe("formatDayWithDate", () => {
  it("formats the weekday with day and month", () => {
    expect(formatDayWithDate(new Date("2026-10-02T00:00:00Z"))).toBe("piątek 2.10");
  });
});

describe("toLocalDate and toIsoDate", () => {
  it("convert a calendar day both ways without a time zone shift", () => {
    const date = toLocalDate("2026-10-25");
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 9, 25]);
    expect(toIsoDate(date)).toBe("2026-10-25");
  });
});
