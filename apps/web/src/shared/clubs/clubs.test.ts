import { describe, expect, it } from "vitest";

import { type Club, groupByCity, matchesSearch } from "./clubs";

const club = (name: string, city: string): Club => ({ id: name, name, city, address: null });

describe("matchesSearch", () => {
  it("ignores case and Polish diacritics, including ł", () => {
    expect(matchesSearch(club("Kortownia", "Gdańsk"), "gdansk")).toBe(true);
    expect(matchesSearch(club("Padel Łódź", "Łódź"), "lodz")).toBe(true);
    expect(matchesSearch(club("Kortownia", "Gdańsk"), "gdynia")).toBe(false);
  });

  it("matches everything for an empty search", () => {
    expect(matchesSearch(club("Kortownia", "Gdańsk"), "  ")).toBe(true);
  });
});

describe("groupByCity", () => {
  it("groups consecutive clubs of one city", () => {
    const groups = groupByCity([
      club("Kortownia", "Gdańsk"),
      club("Zatoka Padla", "Gdańsk"),
      club("Baltic Padel Club", "Gdynia"),
    ]);
    expect(groups.map((group) => [group.city, group.clubs.length])).toEqual([
      ["Gdańsk", 2],
      ["Gdynia", 1],
    ]);
  });
});
