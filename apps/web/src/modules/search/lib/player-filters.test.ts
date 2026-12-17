import { describe, expect, it } from "vitest";

import type { AvailablePlayer } from "@/api/search/queries";

import {
  countOptions,
  filterPlayers,
  type PlayerFilterParams,
  withClubIds,
} from "./player-filters";

const entry = (
  displayName: string,
  player: Partial<AvailablePlayer["player"]> = {},
): AvailablePlayer => ({
  free: [{ start: "17:00", end: "21:00" }],
  hasPendingInvitation: false,
  player: {
    id: displayName,
    displayName,
    level: "C1_B3",
    preferredSide: "LEFT",
    activities: ["MATCH"],
    relationship: "NONE",
    followedByMe: false,
    photo: null,
    attendance: { attended: 0, rated: 0 },
    levelAssessment: { correct: 0, shouldBeHigher: 0, shouldBeLower: 0, rated: 0 },
    ...player,
  },
});

const PLAYERS = [
  entry("Anna"),
  entry("Bartek", {
    level: "B2_B1",
    preferredSide: "RIGHT",
    activities: ["MATCH", "TOURNAMENT"],
    relationship: "FRIEND",
  }),
  entry("Celina", { preferredSide: "BOTH", activities: ["TRAINING"], followedByMe: true }),
  entry("Darek", { level: "C3_C2", preferredSide: "RIGHT", activities: [] }),
];

const names = (players: AvailablePlayer[]) => players.map((p) => p.player.displayName);
const none = { levels: [], sides: [], activities: [], isFriendsOnly: false };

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

  it("keeps players interested in any chosen activity, never one who chose none", () => {
    expect(
      names(filterPlayers(PLAYERS, { ...none, activities: ["TRAINING", "TOURNAMENT"] })),
    ).toEqual(["Bartek", "Celina"]);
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
    expect(counts.activities).toEqual([
      { value: "MATCH", count: 0 },
      { value: "TRAINING", count: 1 },
      { value: "TOURNAMENT", count: 0 },
    ]);
    expect(counts.friends).toBe(1);
  });
});

describe("withClubIds", () => {
  it("keeps chosen clubs and treats none as all of them", () => {
    expect(withClubIds<PlayerFilterParams>({}, ["a"]).clubIds).toEqual(["a"]);
    expect(withClubIds({ clubIds: ["a"] }, []).clubIds).toBeUndefined();
  });
});
