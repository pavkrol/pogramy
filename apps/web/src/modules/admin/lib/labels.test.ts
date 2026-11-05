import { describe, expect, it } from "vitest";

import { changedFieldsLabel } from "./labels";

describe("admin labels (D-087)", () => {
  it("names changed club fields", () => {
    expect(changedFieldsLabel(["name", "address"])).toBe("Nazwa, Adres");
  });
});
