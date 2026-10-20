import { warsawDate } from "@pogramy/validation";
import { describe, expect, it } from "vitest";

import type { AvailablePlayer } from "@/api/search/queries";

import {
  checkSlot,
  countOptions,
  filterPlayers,
  parseSlotSearchParams,
  withClubIds,
} from "./slot-search";

const entry = (
  displayName: string,
  player: Partial<AvailablePlayer["player"]> = {},
): AvailablePlayer => ({
  free: [{ start: "17:00", end: "21:00" }],
  player: {
    id: displayName,
    displayName,
    level: "C1_B3",
    preferredSide: "LEFT",
    relationship: "NONE",
    followedByMe: false,
    ...player,
  },
});

const PLAYERS = [
  entry("Anna"),
  entry("Bartek", { level: "B2_B1", preferredSide: "RIGHT", relationship: "FRIEND" }),
  entry("Celina", { preferredSide: "BOTH", followedByMe: true }),
  entry("Darek", { level: "C3_C2", preferredSide: "RIGHT" }),
];

const names = (players: AvailablePlayer[]) => players.map((p) => p.player.displayName);
const none = { levels: [], sides: [], isFriendsOnly: false };

describe("filterPlayers", () => {
  it("keeps everyone without filters", () => {
    expect(names(filterPlayers(PLAYERS, none))).toEqual(["Anna", "Bartek", "Celina", "Darek"]);
  });

  it("combines options of one group with OR and groups with AND", () => {
    expect(
      names(filterPlayers(PLAYERS, { ...none, levels: ["C1_B3", "C3_C2"], sides: ["RIGHT"] })),
    ).toEqual(["Celina", "Darek"]);
  });

  it("counts a player who plays both sides for either side", () => {
    expect(names(filterPlayers(PLAYERS, { ...none, sides: ["LEFT"] }))).toEqual(["Anna", "Celina"]);
  });

  it("keeps friends and followed players only", () => {
    expect(names(filterPlayers(PLAYERS, { ...none, isFriendsOnly: true }))).toEqual([
      "Bartek",
      "Celina",
    ]);
  });
});

describe("countOptions", () => {
  it("counts each option with the other groups' filters applied", () => {
    const counts = countOptions(PLAYERS, { ...none, levels: ["C1_B3"], sides: ["RIGHT"] });
    expect(counts.levels).toEqual([
      { value: "D", count: 0 },
      { value: "C3_C2", count: 1 },
      { value: "C1_B3", count: 1 },
      { value: "B2_B1", count: 1 },
      { value: "A", count: 0 },
    ]);
    expect(counts.sides).toEqual([
      { value: "LEFT", count: 2 },
      { value: "RIGHT", count: 1 },
    ]);
    expect(counts.friends).toBe(1);
  });
});

describe("parseSlotSearchParams", () => {
  it("keeps valid values and drops the rest", () => {
    expect(
      parseSlotSearchParams({
        date: "2026-10-20",
        start: 1080,
        end: "x",
        levels: ["C1_B3", "Z"],
        sides: ["BOTH", "LEFT"],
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
      isFriendsOnly: undefined,
    });
  });
});

describe("withClubIds", () => {
  it("keeps chosen clubs and treats none as all of them", () => {
    expect(withClubIds({}, ["a"]).clubIds).toEqual(["a"]);
    expect(withClubIds({ clubIds: ["a"] }, []).clubIds).toBeUndefined();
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
