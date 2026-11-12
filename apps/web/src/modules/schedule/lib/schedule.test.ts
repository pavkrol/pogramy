import { describe, expect, it } from "vitest";

import {
  closedByOtherParty,
  invitationsOnDay,
  isWeekEmpty,
  teamCompleteOffers,
  weekDays,
  weekHeading,
  weekOffsetOf,
  weekRange,
} from "./schedule";

const friday = new Date(Date.UTC(2026, 9, 9));

describe("weekDays (D-085)", () => {
  it("runs Monday to Sunday and marks today and past days", () => {
    const days = weekDays(0, friday);
    expect(days.map((day) => day.iso)).toEqual([
      "2026-10-05",
      "2026-10-06",
      "2026-10-07",
      "2026-10-08",
      "2026-10-09",
      "2026-10-10",
      "2026-10-11",
    ]);
    expect(days.filter((day) => day.past).length).toBe(4);
    expect(days.find((day) => day.today)?.iso).toBe("2026-10-09");
  });

  it("names the range, also across months", () => {
    expect(weekRange(weekDays(0, friday))).toBe("5–11 października");
    expect(weekRange(weekDays(3, friday))).toBe("26 października – 1 listopada");
  });

  it("names the current and next week, later ones by their dates", () => {
    expect(weekHeading(0, weekDays(0, friday))).toEqual({
      title: "Ten tydzień",
      range: "5–11 października",
    });
    expect(weekHeading(1, weekDays(1, friday))).toEqual({
      title: "Przyszły tydzień",
      range: "12–18 października",
    });
    expect(weekHeading(3, weekDays(3, friday))).toEqual({
      title: "26 października – 1 listopada",
      range: null,
    });
  });
});

describe("weekOffsetOf", () => {
  it.each([
    ["2026-10-05", 0],
    ["2026-10-11", 0],
    ["2026-10-12", 1],
    ["2026-11-02", 4],
  ])("puts %s in week %i", (day, offset) => {
    expect(weekOffsetOf(day, friday)).toBe(offset);
  });
});

describe("invitationsOnDay", () => {
  it("keeps the invitations starting on the day, in Warsaw minutes", () => {
    const day = weekDays(0, new Date("2026-10-26T00:00:00Z"))[1];
    const invitations = [
      { id: "a", slotStart: "2026-10-27T18:00:00.000Z", slotEnd: "2026-10-27T19:30:00.000Z" },
      { id: "b", slotStart: "2026-10-28T18:00:00.000Z", slotEnd: "2026-10-28T19:30:00.000Z" },
    ];
    expect(
      day &&
        invitationsOnDay(day, invitations).map(({ invitation, start, end }) => [
          invitation.id,
          start,
          end,
        ]),
    ).toEqual([["a", 19 * 60, 20 * 60 + 30]]);
  });
});

const VIEWER = { id: "viewer" };
const ANNA = { id: "anna" };
const CLUB = { id: "club" };
const SLOT = { slotStart: "2026-10-09T17:00:00.000Z", slotEnd: "2026-10-09T18:30:00.000Z" };

const entry = (id: string, data: Record<string, unknown>) => ({
  id,
  status: "PENDING",
  reason: null,
  club: CLUB,
  inviter: VIEWER,
  invitee: ANNA,
  ...SLOT,
  ...data,
});

describe("closedByOtherParty (D-079)", () => {
  const before = new Date("2026-10-09T10:00:00.000Z");

  it("keeps what the other party cancelled, until the slot starts", () => {
    const invitations = [
      entry("game-by-anna", { status: "CANCELLED", reason: "BY_INVITEE" }),
      entry("game-by-viewer", { status: "CANCELLED", reason: "BY_INVITER" }),
      entry("withdrawn", {
        status: "CANCELLED",
        reason: "BY_INVITER",
        inviter: ANNA,
        invitee: VIEWER,
      }),
      entry("filled", {
        status: "CANCELLED",
        reason: "SLOT_FILLED",
        inviter: ANNA,
        invitee: VIEWER,
      }),
      entry("rescheduled", {
        status: "CANCELLED",
        reason: "RESCHEDULED",
        inviter: ANNA,
        invitee: VIEWER,
      }),
      entry("accepted", { status: "ACCEPTED" }),
    ];
    expect(closedByOtherParty(invitations, VIEWER.id, before).map(({ id }) => id)).toEqual([
      "game-by-anna",
      "withdrawn",
      "filled",
    ]);
    expect(closedByOtherParty(invitations, VIEWER.id, new Date(SLOT.slotStart))).toEqual([]);
  });
});

describe("isWeekEmpty (D-098)", () => {
  const before = new Date("2026-10-09T10:00:00.000Z");

  it("is empty only without games, invitations to answer, closed games and free time", () => {
    const sent = entry("sent", { status: "PENDING" });
    expect(isWeekEmpty([sent], 0, VIEWER.id, before)).toBe(true);
    expect(isWeekEmpty([sent], 1, VIEWER.id, before)).toBe(false);
    expect(isWeekEmpty([entry("game", { status: "ACCEPTED" })], 0, VIEWER.id, before)).toBe(false);
    const received = entry("received", { status: "PENDING", inviter: ANNA, invitee: VIEWER });
    expect(isWeekEmpty([received], 0, VIEWER.id, before)).toBe(false);
    const closed = entry("closed", { status: "CANCELLED", reason: "BY_INVITEE" });
    expect(isWeekEmpty([closed], 0, VIEWER.id, before)).toBe(false);
  });
});

describe("teamCompleteOffers (GAME-07, D-040)", () => {
  it("counts the viewer's pending invitations for the identical slot under their last game", () => {
    const offers = teamCompleteOffers(
      [
        entry("game-1", { status: "ACCEPTED" }),
        entry("game-2", { status: "ACCEPTED" }),
        entry("waiting-1", {}),
        entry("waiting-2", {}),
        entry("other-time", { slotEnd: "2026-10-09T19:00:00.000Z" }),
        entry("other-club", { club: { id: "other" } }),
        entry("received", { inviter: ANNA, invitee: VIEWER }),
      ],
      VIEWER.id,
    );
    expect([...offers]).toEqual([["game-2", 2]]);
  });

  it("offers nothing for a received game or without pending invitations", () => {
    expect(
      teamCompleteOffers(
        [
          entry("received-game", { status: "ACCEPTED", inviter: ANNA, invitee: VIEWER }),
          entry("waiting", {}),
        ],
        VIEWER.id,
      ).size,
    ).toBe(0);
    expect(teamCompleteOffers([entry("game", { status: "ACCEPTED" })], VIEWER.id).size).toBe(0);
  });
});
