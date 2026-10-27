import { describe, expect, it } from "vitest";

import {
  closedByOtherParty,
  dayWindows,
  freeHours,
  invitationsOnDay,
  teamCompleteOffers,
  weekDays,
  weekOffsetLabel,
  weekRange,
  withoutGames,
} from "./schedule";

const friday = new Date(Date.UTC(2026, 9, 9));

describe("weekDays (D-069)", () => {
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

  it.each([
    [0, "ten tydzień"],
    [1, "przyszły tydzień"],
    [3, "za 3 tygodnie"],
    [6, "za 6 tygodni"],
  ])("labels offset %i as %s", (offset, label) => {
    expect(weekOffsetLabel(offset)).toBe(label);
  });
});

describe("freeHours", () => {
  it("joins recurring and one-off windows of the day", () => {
    const saturday = weekDays(0, friday)[5];
    if (!saturday) {
      throw new Error("no Saturday");
    }
    const hours = freeHours(saturday, {
      clubs: [],
      recurringWindows: [
        { id: "a", weekday: 6, start: "09:00", end: "13:00" },
        { id: "b", weekday: 2, start: "18:00", end: "21:00" },
      ],
      oneOffWindows: [
        { id: "c", date: "2026-10-10", start: "12:00", end: "14:00" },
        { id: "d", date: "2026-10-10", start: "18:00", end: "20:00" },
      ],
    });
    expect(hours).toEqual([
      { start: 540, end: 840 },
      { start: 1080, end: 1200 },
    ]);
  });
});

describe("dayWindows", () => {
  it("lists the day's weekly and one-off windows separately, by start", () => {
    const saturday = weekDays(0, friday)[5];
    if (!saturday) {
      throw new Error("no Saturday");
    }
    expect(
      dayWindows(saturday, {
        clubs: [],
        recurringWindows: [{ id: "a", weekday: 6, start: "09:00", end: "13:00" }],
        oneOffWindows: [{ id: "c", date: "2026-10-10", start: "08:00", end: "09:00" }],
      }),
    ).toEqual([
      { start: 480, end: 540, kind: "once" },
      { start: 540, end: 780, kind: "weekly" },
    ]);
  });
});

describe("withoutGames (D-016)", () => {
  it("cuts arranged games out of the free hours", () => {
    expect(
      withoutGames([{ start: 18 * 60, end: 21 * 60 }], [{ start: 19 * 60, end: 20 * 60 + 30 }]),
    ).toEqual([
      { start: 18 * 60, end: 19 * 60 },
      { start: 20 * 60 + 30, end: 21 * 60 },
    ]);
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
