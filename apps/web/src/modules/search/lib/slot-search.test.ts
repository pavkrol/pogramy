import { warsawDate } from "@pogramy/validation";
import { describe, expect, it } from "vitest";

import { checkSlot, parseSlotSearchParams } from "./slot-search";

describe("parseSlotSearchParams", () => {
  it("keeps valid values and drops the rest", () => {
    expect(
      parseSlotSearchParams({
        date: "2026-10-20",
        start: 1080,
        end: "x",
        levels: ["C1_B3", "Z"],
        sides: ["BOTH", "LEFT"],
        activities: ["TRAINING", "PADEL"],
        clubIds: [],
        isFriendsOnly: "yes",
      }),
    ).toEqual({
      date: "2026-10-20",
      start: 1080,
      end: undefined,
      clubIds: undefined,
      levels: ["C1_B3"],
      sides: ["LEFT"],
      activities: ["TRAINING"],
      isFriendsOnly: undefined,
    });
  });
});

const TOMORROW = (() => {
  const date = new Date(`${warsawDate()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
})();

describe("checkSlot", () => {
  it("needs a day first, then both hours unless it is the whole day", () => {
    expect(checkSlot({})).toEqual({ error: "Wybierz dzień" });
    expect(checkSlot({ date: TOMORROW }).error).toBeDefined();
    expect(checkSlot({ date: TOMORROW, start: 1080 })).toEqual({ error: "Wybierz godzinę" });
    expect(checkSlot({ date: TOMORROW, isWholeDay: true, start: 1080 })).toEqual({
      slot: { date: TOMORROW },
    });
    expect(checkSlot({ date: TOMORROW, start: 1080, end: 1110 }).error).toBe(
      "Termin musi trwać co najmniej godzinę",
    );
    expect(checkSlot({ date: TOMORROW, start: 1080, end: 1200 })).toEqual({
      slot: { date: TOMORROW, start: 1080, end: 1200 },
    });
  });
});
