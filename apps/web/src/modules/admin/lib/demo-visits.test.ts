import { describe, expect, it } from "vitest";

import {
  describeDemoEvent,
  describeRejection,
  formatVisitLength,
  formatVisitTitle,
} from "./demo-visits";

describe("demo visits (ADM-10)", () => {
  it("names the sign-in, known actions and keeps unknown ones as they are", () => {
    expect(describeDemoEvent({ kind: "SIGN_IN", operation: null })).toBe("Wejście na konto demo");
    expect(describeDemoEvent({ kind: "MUTATION", operation: "sendInvitation" })).toBe(
      "Wysłanie zaproszenia",
    );
    expect(describeDemoEvent({ kind: "MUTATION", operation: "grantAdmin" })).toBe("grantAdmin");
  });

  it("names a rejection by its code", () => {
    expect(describeRejection("SLOT_TAKEN")).toBe("termin zajęty");
    expect(describeRejection("INTERNAL_SERVER_ERROR")).toBe("INTERNAL_SERVER_ERROR");
  });

  it("measures a visit in minutes, at least one", () => {
    expect(formatVisitLength("2026-12-15T13:02:00Z", "2026-12-15T13:02:00Z")).toBe("—");
    expect(formatVisitLength("2026-12-15T13:02:00Z", "2026-12-15T13:02:20Z")).toBe("1 min");
    expect(formatVisitLength("2026-12-15T13:02:00Z", "2026-12-15T13:14:10Z")).toBe("12 min");
  });

  it("titles a visit with its start in Warsaw time", () => {
    expect(formatVisitTitle("2026-12-15T13:02:00Z")).toBe("Wizyta 15 grudnia 2026, 14:02");
  });
});
