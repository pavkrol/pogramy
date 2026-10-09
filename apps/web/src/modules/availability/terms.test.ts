import { describe, expect, it } from "vitest";

import { formatOneOffDate, groupRecurring, weekdaysLabel } from "./terms";

describe("groupRecurring (D-068)", () => {
  it("shows days with identical hours as one term, ordered by the first day", () => {
    const groups = groupRecurring([
      { id: "sat", weekday: 6, start: "09:00", end: "13:00" },
      { id: "tue", weekday: 2, start: "18:00", end: "21:00" },
      { id: "thu", weekday: 4, start: "18:00", end: "21:00" },
    ]);
    expect(groups).toEqual([
      { ids: ["tue", "thu"], weekdays: [2, 4], start: 1080, end: 1260 },
      { ids: ["sat"], weekdays: [6], start: 540, end: 780 },
    ]);
  });
});

describe("weekdaysLabel", () => {
  it.each([
    [[2, 4], "Wtorki i czwartki"],
    [[6], "Soboty"],
    [[1, 3, 5], "Poniedziałki, środy i piątki"],
    [[5, 4, 3, 2, 1], "Od poniedziałku do piątku"],
    [[7, 6], "Weekendy"],
    [[1, 2, 3, 4, 5, 6, 7], "Codziennie"],
  ])("%j → %s", (weekdays, label) => {
    expect(weekdaysLabel(weekdays)).toBe(label);
  });
});

describe("formatOneOffDate", () => {
  it("names the weekday and the day", () => {
    expect(formatOneOffDate("2026-10-17")).toBe("sobota 17.10");
  });
});
