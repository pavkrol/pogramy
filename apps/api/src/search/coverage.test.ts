import { describe, expect, it } from "vitest";

import { coveringInterval } from "./coverage.js";

const slot = { start: 18 * 60, end: 19 * 60 + 30 };

describe("coveringInterval", () => {
  it("returns the window that contains the whole slot", () => {
    expect(coveringInterval([{ start: 17 * 60, end: 21 * 60 }], slot)).toEqual({
      start: 17 * 60,
      end: 21 * 60,
    });
  });

  it("returns nothing when a window covers only part of the slot", () => {
    expect(coveringInterval([{ start: 18 * 60 + 30, end: 21 * 60 }], slot)).toBeUndefined();
  });

  it("joins touching windows into one", () => {
    const windows = [
      { start: 19 * 60, end: 22 * 60 },
      { start: 17 * 60, end: 19 * 60 },
    ];
    expect(coveringInterval(windows, slot)).toEqual({ start: 17 * 60, end: 22 * 60 });
  });

  it("does not join windows with a gap between them", () => {
    const windows = [
      { start: 17 * 60, end: 18 * 60 + 30 },
      { start: 19 * 60, end: 22 * 60 },
    ];
    expect(coveringInterval(windows, slot)).toBeUndefined();
  });
});
