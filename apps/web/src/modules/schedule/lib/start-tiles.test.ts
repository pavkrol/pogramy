import { describe, expect, it } from "vitest";

import { describeChange, startTiles } from "./start-tiles";

const none = {
  received: 0,
  sent: 0,
  unreadConversations: 0,
  pendingRatings: 0,
  absences: [],
  changes: [],
  hasAvailability: true,
  isWeekEmpty: false,
};

describe("startTiles (D-085)", () => {
  it("shows nothing when there is nothing to report", () => {
    expect(startTiles(none)).toEqual([]);
  });

  it("puts tiles asking for action first", () => {
    const tiles = startTiles({
      received: 2,
      sent: 1,
      unreadConversations: 3,
      pendingRatings: 0,
      absences: [],
      changes: [{ status: "ACCEPTED", slotStart: "2026-11-03T18:00:00.000Z" }],
      hasAvailability: false,
      isWeekEmpty: false,
    });
    expect(tiles.map((tile) => [tile.kind, tile.tone])).toEqual([
      ["invitations", "warning"],
      ["changes", "warning"],
      ["availability", "warning"],
      ["messages", "brand"],
    ]);
    expect(tiles[0]?.lines).toEqual([
      "Otrzymane: 2 czekają na Twoją odpowiedź",
      "Wysłane: 1 bez odpowiedzi",
    ]);
    expect(tiles[3]?.lines).toEqual(["3 nieprzeczytane"]);
  });

  it("leaves availability to the empty week's illustration (D-098)", () => {
    expect(startTiles({ ...none, hasAvailability: false, isWeekEmpty: true })).toEqual([]);
    expect(startTiles({ ...none, hasAvailability: false })).toEqual([
      { kind: "availability", tone: "warning", lines: ["Nie masz ustawionych terminów"] },
    ]);
  });

  it("links sent invitations alone to their tab, after the rest", () => {
    expect(startTiles({ ...none, sent: 1, unreadConversations: 1 })).toEqual([
      { kind: "messages", tone: "brand", lines: ["1 nieprzeczytana"] },
      { kind: "invitations", tone: "brand", lines: ["Wysłane: 1 bez odpowiedzi"], tab: "sent" },
    ]);
  });

  it("asks for ratings after the changes, counting the games (D-091)", () => {
    expect(startTiles({ ...none, pendingRatings: 3, unreadConversations: 1 })).toEqual([
      { kind: "ratings", tone: "warning", lines: ["3 gry czekają na ocenę"] },
      { kind: "messages", tone: "brand", lines: ["1 nieprzeczytana"] },
    ]);
    expect(startTiles({ ...none, pendingRatings: 1 })[0]?.lines).toEqual(["1 gra czeka na ocenę"]);
    expect(startTiles({ ...none, pendingRatings: 5 })[0]?.lines).toEqual(["5 gier czeka na ocenę"]);
  });

  it("puts a no-show to review first (D-092)", () => {
    const absence = { name: "Kuba", slotStart: "2026-11-04T18:00:00.000Z" };
    expect(startTiles({ ...none, received: 1, absences: [absence] })[0]).toEqual({
      kind: "absence",
      tone: "warning",
      lines: ["Kuba · śr 4.11, 19:00"],
    });
    expect(startTiles({ ...none, absences: [absence, absence] })[0]?.lines).toEqual([
      "2 nieobecności do sprawdzenia",
    ]);
  });

  it("counts several changes and points at the first one's day", () => {
    expect(
      startTiles({
        ...none,
        changes: [
          { status: "CANCELLED", reason: "BY_INVITER", slotStart: "2026-11-05T18:00:00.000Z" },
          { status: "ACCEPTED", slotStart: "2026-11-07T08:00:00.000Z" },
        ],
      }),
    ).toEqual([
      { kind: "changes", tone: "warning", lines: ["2 zmiany w Twoich grach"], day: "2026-11-05" },
    ]);
  });
});

describe("describeChange (D-079)", () => {
  it.each([
    [{ status: "ACCEPTED" }, "Przyjęte zaproszenie: cz 5.11, 19:00"],
    [{ status: "CANCELLED", reason: "BY_INVITEE" }, "Odwołane: cz 5.11, 19:00"],
    [{ status: "CANCELLED", reason: "SLOT_FILLED" }, "Skład już pełny: cz 5.11, 19:00"],
  ])("names %o", (change, label) => {
    expect(describeChange({ ...change, slotStart: "2026-11-05T18:00:00.000Z" })).toBe(label);
  });
});
