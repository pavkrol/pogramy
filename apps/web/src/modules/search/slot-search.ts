import { availablePlayersSchema } from "@pogramy/validation";

import type { AvailablePlayer } from "@/api/search/queries";
import { formatDayWithDate } from "@/shared/lib/dates";
import { LEVEL_CODES, type PlayerLevel, type PreferredSide } from "@/shared/lib/player";
import { formatRange } from "@/shared/lib/time";

export type SideFilter = Exclude<PreferredSide, "BOTH">;

export const LEVELS = Object.keys(LEVEL_CODES).filter(
  (level): level is PlayerLevel => level in LEVEL_CODES,
);
export const SIDES: SideFilter[] = ["LEFT", "RIGHT"];

// Everything the search keeps in the URL, so a reload or a shared link shows the same results.
export interface SlotSearchParams {
  date?: string;
  start?: number;
  end?: number;
  isWholeDay?: boolean;
  clubIds?: string[];
  levels?: PlayerLevel[];
  sides?: SideFilter[];
  isFriendsOnly?: boolean;
}

const isLevel = (value: unknown): value is PlayerLevel =>
  typeof value === "string" && value in LEVEL_CODES;

const isSide = (value: unknown): value is SideFilter => value === "LEFT" || value === "RIGHT";

const minutesOf = (value: unknown) =>
  typeof value === "number" && Number.isInteger(value) ? value : undefined;

const nonEmpty = <T>(values: T[]) => (values.length > 0 ? values : undefined);

const listOf = <T>(value: unknown, isItem: (item: unknown) => item is T) =>
  Array.isArray(value) ? nonEmpty(value.filter(isItem)) : undefined;

// The API validates the slot again; this only drops values that cannot be search params.
export const parseSlotSearchParams = (search: Record<string, unknown>): SlotSearchParams => ({
  date:
    typeof search.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(search.date)
      ? search.date
      : undefined,
  start: minutesOf(search.start),
  end: minutesOf(search.end),
  isWholeDay: search.isWholeDay === true ? true : undefined,
  clubIds: listOf(search.clubIds, (item): item is string => typeof item === "string"),
  levels: listOf(search.levels, isLevel),
  sides: listOf(search.sides, isSide),
  isFriendsOnly: search.isFriendsOnly === true ? true : undefined,
});

export interface PlayerFilters {
  levels: PlayerLevel[];
  sides: SideFilter[];
  isFriendsOnly: boolean;
}

const isKnown = (entry: AvailablePlayer) =>
  entry.player.relationship === "FRIEND" || entry.player.followedByMe;

const matchesLevel = (entry: AvailablePlayer, levels: PlayerLevel[]) =>
  levels.length === 0 || (entry.player.level !== null && levels.includes(entry.player.level));

// D-071: a player who plays both sides matches "Lewa" and "Prawa".
const playsSide = (entry: AvailablePlayer, side: SideFilter) =>
  entry.player.preferredSide === side || entry.player.preferredSide === "BOTH";

const matchesSides = (entry: AvailablePlayer, sides: SideFilter[]) =>
  sides.length === 0 || sides.some((side) => playsSide(entry, side));

const matchesFriends = (entry: AvailablePlayer, isFriendsOnly: boolean) =>
  !isFriendsOnly || isKnown(entry);

export const filterPlayers = (players: AvailablePlayer[], filters: PlayerFilters) =>
  players.filter(
    (entry) =>
      matchesLevel(entry, filters.levels) &&
      matchesSides(entry, filters.sides) &&
      matchesFriends(entry, filters.isFriendsOnly),
  );

// Each option counts the results it would give with the other groups' filters applied.
export const countOptions = (players: AvailablePlayer[], filters: PlayerFilters) => {
  const forLevels = players.filter(
    (entry) => matchesSides(entry, filters.sides) && matchesFriends(entry, filters.isFriendsOnly),
  );
  const forSides = players.filter(
    (entry) => matchesLevel(entry, filters.levels) && matchesFriends(entry, filters.isFriendsOnly),
  );
  const forFriends = players.filter(
    (entry) => matchesLevel(entry, filters.levels) && matchesSides(entry, filters.sides),
  );
  return {
    levels: LEVELS.map((level) => ({
      value: level,
      count: forLevels.filter((entry) => entry.player.level === level).length,
    })),
    sides: SIDES.map((side) => ({
      value: side,
      count: forSides.filter((entry) => playsSide(entry, side)).length,
    })),
    friends: forFriends.filter(isKnown).length,
  };
};

export const filtersOf = (params: SlotSearchParams): PlayerFilters => ({
  levels: params.levels ?? [],
  sides: params.sides ?? [],
  isFriendsOnly: params.isFriendsOnly ?? false,
});

// Defaults stay out of the URL: no clubs chosen means all of them, no levels or sides, everyone.
export const withClubIds = (params: SlotSearchParams, clubIds: string[]): SlotSearchParams => ({
  ...params,
  clubIds: clubIds.length > 0 ? clubIds : undefined,
});

export const withFilters = (
  params: SlotSearchParams,
  filters: PlayerFilters,
): SlotSearchParams => ({
  ...params,
  levels: filters.levels.length > 0 ? filters.levels : undefined,
  sides: filters.sides.length > 0 ? filters.sides : undefined,
  isFriendsOnly: filters.isFriendsOnly || undefined,
});

export const withoutFilters = (params: SlotSearchParams): SlotSearchParams => ({
  ...params,
  clubIds: undefined,
  levels: undefined,
  sides: undefined,
  isFriendsOnly: undefined,
});

// "wtorek 20.10, 19:00–20:00", or "wtorek 20.10, cały dzień" without hours.
export const slotLabel = (date: string, start?: number, end?: number) =>
  `${formatDayWithDate(new Date(`${date}T00:00:00Z`))}, ${
    start !== undefined && end !== undefined ? formatRange(start, end) : "cały dzień"
  }`;

export const appliedFilterCount = (params: SlotSearchParams) =>
  (params.clubIds?.length ?? 0) +
  (params.levels?.length ?? 0) +
  (params.sides?.length ?? 0) +
  (params.isFriendsOnly ? 1 : 0);

interface SlotInput {
  date?: string;
  start?: number;
  end?: number;
  isWholeDay?: boolean;
}

// Without the whole-day switch both hours are required, although the API reads no hours as the whole day.
export const checkSlot = ({ date, start, end, isWholeDay }: SlotInput) => {
  const hours = isWholeDay ? {} : { start, end };
  const result = availablePlayersSchema.safeParse({ date, ...hours });
  if (!result.success) {
    return { error: result.error.issues[0]?.message };
  }
  if (!isWholeDay && (start === undefined || end === undefined)) {
    return { error: "Wybierz godzinę" };
  }
  return { slot: { date: result.data.date, ...hours } };
};
