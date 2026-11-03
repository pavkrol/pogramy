import { describe, expect, it } from "vitest";

import { decodeCursor, entryCursor, mergeNewestFirst } from "./entries.js";

const at = (iso: string, id: string) => ({ id, createdAt: new Date(iso) });

describe("conversation entries (D-081)", () => {
  it("round-trips a cursor", () => {
    const entry = at("2026-11-03T10:00:00.000Z", "01a1");
    expect(decodeCursor(entryCursor(entry))).toEqual(entry);
  });

  it("rejects a malformed cursor", () => {
    expect(() => decodeCursor("nonsense")).toThrow();
    expect(() => decodeCursor("not-a-date_01a1")).toThrow();
  });

  it("merges messages and invitations newest first, by id at the same time", () => {
    const merged = mergeNewestFirst(
      [at("2026-11-03T10:00:00.000Z", "m1"), at("2026-11-03T08:00:00.000Z", "m2")],
      [at("2026-11-03T09:00:00.000Z", "i1"), at("2026-11-03T10:00:00.000Z", "i2")],
    );
    expect(merged.map(({ id }) => id)).toEqual(["m1", "i2", "i1", "m2"]);
  });
});
