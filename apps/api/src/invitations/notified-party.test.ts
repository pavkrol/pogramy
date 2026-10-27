import { describe, expect, it } from "vitest";

import { notifiedPartyId } from "./notified-party.js";

const parties = { inviterId: "inviter", inviteeId: "invitee" };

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
