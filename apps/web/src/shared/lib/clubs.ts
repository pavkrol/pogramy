interface Located {
  name: string;
  city: string;
}

export interface CityGroup<T extends Located> {
  city: string;
  clubs: T[];
}

// "ł" has no decomposed form, so NFD alone would not match "lodz" with "Łódź".
const normalize = (text: string) =>
  text
    .toLocaleLowerCase("pl")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replaceAll("ł", "l");

export const matchesSearch = (club: Located, search: string) => {
  const query = normalize(search.trim());
  return query === "" || normalize(`${club.name} ${club.city}`).includes(query);
};

// The API already sorts by city and name.
export const groupByCity = <T extends Located>(clubs: T[]): CityGroup<T>[] =>
  clubs.reduce<CityGroup<T>[]>((groups, club) => {
    const last = groups.at(-1);
    if (last?.city === club.city) {
      last.clubs.push(club);
    } else {
      groups.push({ city: club.city, clubs: [club] });
    }
    return groups;
  }, []);
