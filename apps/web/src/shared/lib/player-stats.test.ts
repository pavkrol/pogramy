import { describe, expect, it } from "vitest";

import { hasEnoughRatings, prevailingLevel } from "./player-stats";

const counts = (correct: number, shouldBeHigher: number, shouldBeLower: number) => ({
  correct,
  shouldBeHigher,
  shouldBeLower,
  rated: correct + shouldBeHigher + shouldBeLower,
});

describe("prevailingLevel", () => {
  it("picks the most frequent answer", () => {
    expect(prevailingLevel(counts(5, 2, 1))).toBe("CORRECT");
    expect(prevailingLevel(counts(1, 4, 2))).toBe("SHOULD_BE_HIGHER");
    expect(prevailingLevel(counts(1, 0, 3))).toBe("SHOULD_BE_LOWER");
  });

  it("treats a tie as correct", () => {
    expect(prevailingLevel(counts(2, 2, 0))).toBe("CORRECT");
    expect(prevailingLevel(counts(0, 2, 2))).toBe("CORRECT");
    expect(prevailingLevel(counts(1, 3, 3))).toBe("CORRECT");
  });
});

describe("hasEnoughRatings", () => {
  it("needs at least four ratings", () => {
    expect(hasEnoughRatings(3)).toBe(false);
    expect(hasEnoughRatings(4)).toBe(true);
  });
});
