import { describe, expect, it } from "vitest";

import { groupByHours, weekdaysLabel } from "./recurring";

describe("groupByHours (D-068)", () => {
  it("shows days with identical hours as one group, ordered by the first day", () => {
    const groups = groupByHours([
      { weekday: 6, start: "09:00", end: "13:00" },
      { weekday: 2, start: "18:00", end: "21:00" },
      { weekday: 4, start: "18:00", end: "21:00" },
    ]);
    expect(groups.map(({ weekdays, start, end }) => ({ weekdays, start, end }))).toEqual([
      { weekdays: [2, 4], start: 1080, end: 1260 },
      { weekdays: [6], start: 540, end: 780 },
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
