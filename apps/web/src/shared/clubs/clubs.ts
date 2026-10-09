import type { ClubsQuery } from "@pogramy/graphql-client";

export type Club = ClubsQuery["clubs"][number];

export interface CityClubs {
  city: string;
  clubs: Club[];
}

// "ł" has no decomposed form, so NFD alone would not match "lodz" with "Łódź".
const normalize = (text: string) =>
  text
    .toLocaleLowerCase("pl")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replaceAll("ł", "l");

export const matchesSearch = (club: Club, search: string) => {
  const query = normalize(search.trim());
  return query === "" || normalize(`${club.name} ${club.city}`).includes(query);
};

// The API already sorts by city and name.
export const groupByCity = (clubs: Club[]): CityClubs[] =>
  clubs.reduce<CityClubs[]>((groups, club) => {
    const last = groups.at(-1);
    if (last?.city === club.city) {
      last.clubs.push(club);
    } else {
      groups.push({ city: club.city, clubs: [club] });
    }
    return groups;
  }, []);
