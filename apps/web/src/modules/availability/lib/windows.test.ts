import { describe, expect, it } from "vitest";

import { groupRecurring } from "./windows";

describe("groupRecurring (D-068)", () => {
  it("shows days with identical hours as one group, ordered by the first day", () => {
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
