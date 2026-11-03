import { describe, expect, it } from "vitest";

import { notifiedPartyId, visibleReason } from "./notified-party.js";

const parties = { inviterId: "inviter", inviteeId: "invitee", blockedById: null };

describe("notifiedPartyId (D-079)", () => {
  it("notifies the party who did not make the change", () => {
    expect(notifiedPartyId({ ...parties, status: "PENDING", reason: null })).toBe("invitee");
    expect(notifiedPartyId({ ...parties, status: "ACCEPTED", reason: null })).toBe("inviter");
    expect(notifiedPartyId({ ...parties, status: "CANCELLED", reason: "BY_INVITER" })).toBe(
      "invitee",
    );
    expect(notifiedPartyId({ ...parties, status: "CANCELLED", reason: "SLOT_FILLED" })).toBe(
      "invitee",
    );
    expect(notifiedPartyId({ ...parties, status: "CANCELLED", reason: "BY_INVITEE" })).toBe(
      "inviter",
    );
  });

  it("notifies nobody of declines and other closures yet", () => {
    expect(notifiedPartyId({ ...parties, status: "DECLINED", reason: "BY_INVITEE" })).toBeNull();
    expect(notifiedPartyId({ ...parties, status: "DECLINED", reason: "SLOT_TAKEN" })).toBeNull();
    expect(notifiedPartyId({ ...parties, status: "CANCELLED", reason: "RESCHEDULED" })).toBeNull();
    expect(notifiedPartyId({ ...parties, status: "EXPIRED", reason: null })).toBeNull();
  });
});

describe("a cancellation by a block (D-046)", () => {
  const blockedByInviter = {
    ...parties,
    status: "CANCELLED" as const,
    reason: "BLOCKED" as const,
    blockedById: "inviter",
  };

  it("notifies the player who was blocked", () => {
    expect(notifiedPartyId(blockedByInviter)).toBe("invitee");
    expect(notifiedPartyId({ ...blockedByInviter, blockedById: "invitee" })).toBe("inviter");
  });

  it("shows BLOCKED only to the player who blocked", () => {
    expect(visibleReason(blockedByInviter, "inviter")).toBe("BLOCKED");
    expect(visibleReason(blockedByInviter, "invitee")).toBe("BY_INVITER");
    expect(visibleReason({ ...blockedByInviter, blockedById: "invitee" }, "inviter")).toBe(
      "BY_INVITEE",
    );
  });
});
