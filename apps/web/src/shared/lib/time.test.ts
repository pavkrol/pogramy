import { describe, expect, it } from "vitest";

import { formatRange, TIME_OPTIONS, toLocalTime, toMinutes } from "./time";

describe("availability times", () => {
  it("converts between LocalTime and minutes", () => {
    expect(toMinutes("09:30")).toBe(570);
    expect(toLocalTime(570)).toBe("09:30");
    expect(toLocalTime(1440)).toBe("24:00");
  });

  it("formats a range the way people write it", () => {
    expect(formatRange(540, 780)).toBe("9:00–13:00");
  });

  it("offers 6:00 to 24:00 in 30-minute steps", () => {
    expect(TIME_OPTIONS.at(0)).toBe(360);
    expect(TIME_OPTIONS.at(-1)).toBe(1440);
    expect(TIME_OPTIONS).toHaveLength(37);
  });
});
