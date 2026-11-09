import { describe, expect, it } from "vitest";

import { changedFieldsLabel, reportReason } from "./labels";

describe("admin labels (D-087)", () => {
  it("names changed club fields", () => {
    expect(changedFieldsLabel(["name", "address"])).toBe("Nazwa, Adres");
  });

  it("names a no-show dispute by its type and other reports by category (D-092)", () => {
    expect(reportReason({ type: "NO_SHOW_DISPUTE", category: null })).toBe("Spór o nieobecność");
    expect(reportReason({ type: "ABUSE", category: "SPAM" })).toBe("Spam lub oszustwo");
  });
});
