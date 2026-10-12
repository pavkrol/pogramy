import { afterEach, describe, expect, it, vi } from "vitest";

import {
  readStored,
  readStoredJson,
  removeStored,
  writeStored,
  writeStoredJson,
} from "./browser-storage";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

describe("browser storage", () => {
  it("keeps text and JSON in the chosen storage", () => {
    writeStored("local", "theme", "dark");
    writeStoredJson("session", "draft", { step: 2 });
    expect(readStored("local", "theme")).toBe("dark");
    expect(readStoredJson("session", "draft")).toEqual({ step: 2 });
    expect(readStored("session", "theme")).toBeUndefined();
  });

  it("forgets a removed key", () => {
    writeStored("session", "draft", "x");
    removeStored("session", "draft");
    expect(readStored("session", "draft")).toBeUndefined();
  });

  it("treats broken JSON as nothing stored", () => {
    writeStored("session", "draft", "{not json");
    expect(readStoredJson("session", "draft")).toBeUndefined();
  });

  it("never throws when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => writeStoredJson("session", "draft", { step: 1 })).not.toThrow();
    expect(readStoredJson("session", "draft")).toBeUndefined();
  });
});
