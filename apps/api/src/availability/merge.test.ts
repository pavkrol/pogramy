import { describe, expect, it } from "vitest";

import { absorb } from "./merge.js";

const window = (id: string, start: number, end: number) => ({ id, start, end });

describe("absorb (D-068)", () => {
  const existing = [window("morning", 540, 660), window("evening", 1080, 1260)];

  it("keeps a separate window when nothing overlaps", () => {
    const result = absorb(existing, { start: 720, end: 840 });
    expect(result.absorbed).toEqual([]);
    expect(result.merged).toEqual({ start: 720, end: 840 });
  });

  it("merges an overlapping window", () => {
    const result = absorb(existing, { start: 1020, end: 1140 });
    expect(result.absorbed.map((w) => w.id)).toEqual(["evening"]);
    expect(result.merged).toEqual({ start: 1020, end: 1260 });
  });

  it("merges windows that only touch", () => {
    const result = absorb(existing, { start: 660, end: 720 });
    expect(result.absorbed.map((w) => w.id)).toEqual(["morning"]);
    expect(result.merged).toEqual({ start: 540, end: 720 });
  });

  it("bridges two windows into one", () => {
    const result = absorb(existing, { start: 600, end: 1100 });
    expect(result.absorbed.map((w) => w.id)).toEqual(["morning", "evening"]);
    expect(result.merged).toEqual({ start: 540, end: 1260 });
  });
});
