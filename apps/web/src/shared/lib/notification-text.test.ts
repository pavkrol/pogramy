import { describe, expect, it } from "vitest";

import { notificationDetails, notificationTarget } from "./notification-text";

const invitation = {
  slotStart: "2026-11-17T18:00:00.000Z",
  slotEnd: "2026-11-17T19:30:00.000Z",
  club: { name: "Kortownia" },
};

describe("notificationDetails", () => {
  it("names the player, the slot in Warsaw time and the club", () => {
    expect(notificationDetails({ player: { displayName: "Kuba" }, invitation })).toBe(
      "Kuba · wt 17.11, 19:00–20:30 · Kortownia",
    );
  });

  it("points to the profile for a decision about the player's own content (D-105)", () => {
    expect(notificationDetails({ event: "DESCRIPTION_REJECTED" })).toBe("Sprawdź powód w profilu");
    expect(notificationTarget("PHOTO_REJECTED")).toBe("/profile");
    expect(notificationDetails({ event: "PHOTO_APPROVED" })).toBe(
      "Po sprawdzeniu inni widzą Twoje nowe zdjęcie",
    );
    expect(notificationTarget("PHOTO_APPROVED")).toBe("/profile");
  });

  it("gives the day of a report", () => {
    expect(
      notificationDetails({
        player: null,
        invitation: null,
        reportedAt: "2026-11-02T09:00:00.000Z",
      }),
    ).toBe("Zgłoszenie z 2.11");
  });
});

describe("notificationTarget", () => {
  it("opens the invitations for a new one, Start for games and nothing for a report", () => {
    expect(notificationTarget("INVITATION_RECEIVED")).toBe("/invitations");
    expect(notificationTarget("FRIEND_REQUEST_RECEIVED")).toBe("/friends");
    expect(notificationTarget("GAME_CANCELLED")).toBe("/");
    expect(notificationTarget("REPORT_RESOLVED")).toBeUndefined();
  });
});
