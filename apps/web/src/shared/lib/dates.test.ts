import { describe, expect, it } from "vitest";

import {
  formatDayWithDate,
  formatShortDay,
  nextDays,
  toIsoDate,
  toLocalDate,
  toWarsawTime,
  warsawToday,
} from "./dates";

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
      "cz 1",
      "pt 2",
    ]);
  });
});

describe("formatDayWithDate", () => {
  it("formats the weekday with day and month", () => {
    expect(formatDayWithDate("2026-10-02")).toBe("piątek 2.10");
  });
});

describe("toLocalDate and toIsoDate", () => {
  it("convert a calendar day both ways without a time zone shift", () => {
    const date = toLocalDate("2026-10-25");
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 9, 25]);
    expect(toIsoDate(date)).toBe("2026-10-25");
  });
});

describe("toWarsawTime", () => {
  it("reads an instant as the Warsaw day and minutes, also across midnight and DST", () => {
    expect(toWarsawTime("2026-10-27T18:00:00.000Z")).toEqual({
      date: "2026-10-27",
      minute: 19 * 60,
    });
    expect(toWarsawTime("2026-07-01T22:30:00.000Z")).toEqual({ date: "2026-07-02", minute: 30 });
  });
});

describe("formatShortDay", () => {
  it("writes a short weekday and the date", () => {
    expect(formatShortDay("2026-10-27")).toBe("Wt 27.10");
  });
});
