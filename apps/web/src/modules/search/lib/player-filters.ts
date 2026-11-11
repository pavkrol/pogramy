import type { AvailablePlayer } from "@/api/search/queries";
import {
  type Activity,
  ACTIVITY_LABELS,
  LEVEL_CODES,
  type PlayerLevel,
  type PreferredSide,
} from "@/shared/lib/player";

export type SideFilter = Exclude<PreferredSide, "BOTH">;

export const LEVELS = Object.keys(LEVEL_CODES).filter(
  (level): level is PlayerLevel => level in LEVEL_CODES,
);
export const SIDES: SideFilter[] = ["LEFT", "RIGHT"];
export const ACTIVITIES = Object.keys(ACTIVITY_LABELS).filter(
  (activity): activity is Activity => activity in ACTIVITY_LABELS,
);

// Filters both searches keep in the URL, so a reload or a shared link shows the same results.
export interface PlayerFilterParams {
  clubIds?: string[];
  levels?: PlayerLevel[];
  sides?: SideFilter[];
  activities?: Activity[];
  isFriendsOnly?: boolean;
}

// Any result list whose entries carry a player: available players (GAME-01), club players (GAME-02).
export interface PlayerEntry {
  player: Pick<
    AvailablePlayer["player"],
    "level" | "preferredSide" | "activities" | "relationship" | "followedByMe"
  >;
}

const isLevel = (value: unknown): value is PlayerLevel =>
  typeof value === "string" && value in LEVEL_CODES;

const isSide = (value: unknown): value is SideFilter => value === "LEFT" || value === "RIGHT";

const isActivity = (value: unknown): value is Activity =>
  typeof value === "string" && value in ACTIVITY_LABELS;

const nonEmpty = <T>(values: T[]) => (values.length > 0 ? values : undefined);

const listOf = <T>(value: unknown, isItem: (item: unknown) => item is T) =>
  Array.isArray(value) ? nonEmpty(value.filter(isItem)) : undefined;

// Drops values that cannot be filters; the API checks the clubs again.
export const parsePlayerFilterParams = (search: Record<string, unknown>): PlayerFilterParams => ({
  clubIds: listOf(search.clubIds, (item): item is string => typeof item === "string"),
  levels: listOf(search.levels, isLevel),
  sides: listOf(search.sides, isSide),
  activities: listOf(search.activities, isActivity),
  isFriendsOnly: search.isFriendsOnly === true ? true : undefined,
});

export interface PlayerFilters {
  levels: PlayerLevel[];
  sides: SideFilter[];
  activities: Activity[];
  isFriendsOnly: boolean;
}

const isKnown = (entry: PlayerEntry) =>
  entry.player.relationship === "FRIEND" || entry.player.followedByMe;

const matchesLevel = (entry: PlayerEntry, levels: PlayerLevel[]) =>
  levels.length === 0 || (entry.player.level !== null && levels.includes(entry.player.level));

// D-071: a player who plays both sides matches "Lewa" and "Prawa".
const playsSide = (entry: PlayerEntry, side: SideFilter) =>
  entry.player.preferredSide === side || entry.player.preferredSide === "BOTH";

const matchesSides = (entry: PlayerEntry, sides: SideFilter[]) =>
  sides.length === 0 || sides.some((side) => playsSide(entry, side));

// D-093: any of the chosen activities; a player who chose none matches only without this filter.
const matchesActivities = (entry: PlayerEntry, activities: Activity[]) =>
  activities.length === 0 ||
  activities.some((activity) => entry.player.activities.includes(activity));

const matchesFriends = (entry: PlayerEntry, isFriendsOnly: boolean) =>
  !isFriendsOnly || isKnown(entry);

export const filterPlayers = <T extends PlayerEntry>(players: T[], filters: PlayerFilters) =>
  players.filter(
    (entry) =>
      matchesLevel(entry, filters.levels) &&
      matchesSides(entry, filters.sides) &&
      matchesActivities(entry, filters.activities) &&
      matchesFriends(entry, filters.isFriendsOnly),
  );

// Each option counts the results it would give with the other groups' filters applied.
export const countOptions = (players: PlayerEntry[], filters: PlayerFilters) => {
  const forLevels = players.filter(
    (entry) =>
      matchesSides(entry, filters.sides) &&
      matchesActivities(entry, filters.activities) &&
      matchesFriends(entry, filters.isFriendsOnly),
  );
  const forSides = players.filter(
    (entry) =>
      matchesLevel(entry, filters.levels) &&
      matchesActivities(entry, filters.activities) &&
      matchesFriends(entry, filters.isFriendsOnly),
  );
  const forActivities = players.filter(
    (entry) =>
      matchesLevel(entry, filters.levels) &&
      matchesSides(entry, filters.sides) &&
      matchesFriends(entry, filters.isFriendsOnly),
  );
  const forFriends = players.filter(
    (entry) =>
      matchesLevel(entry, filters.levels) &&
      matchesSides(entry, filters.sides) &&
      matchesActivities(entry, filters.activities),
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
    activities: ACTIVITIES.map((activity) => ({
      value: activity,
      count: forActivities.filter((entry) => entry.player.activities.includes(activity)).length,
    })),
    friends: forFriends.filter(isKnown).length,
  };
};

export const filtersOf = (params: PlayerFilterParams): PlayerFilters => ({
  levels: params.levels ?? [],
  sides: params.sides ?? [],
  activities: params.activities ?? [],
  isFriendsOnly: params.isFriendsOnly ?? false,
});

// Defaults stay out of the URL: no clubs chosen means all of them, no levels or sides, everyone.
export const withClubIds = <P extends PlayerFilterParams>(params: P, clubIds: string[]): P => ({
  ...params,
  clubIds: clubIds.length > 0 ? clubIds : undefined,
});

export const withFilters = <P extends PlayerFilterParams>(
  params: P,
  filters: PlayerFilters,
): P => ({
  ...params,
  levels: filters.levels.length > 0 ? filters.levels : undefined,
  sides: filters.sides.length > 0 ? filters.sides : undefined,
  activities: filters.activities.length > 0 ? filters.activities : undefined,
  isFriendsOnly: filters.isFriendsOnly || undefined,
});

export const withoutFilters = <P extends PlayerFilterParams>(params: P): P => ({
  ...params,
  clubIds: undefined,
  levels: undefined,
  sides: undefined,
  activities: undefined,
  isFriendsOnly: undefined,
});

export const appliedFilterCount = (params: PlayerFilterParams) =>
  (params.clubIds?.length ?? 0) +
  (params.levels?.length ?? 0) +
  (params.sides?.length ?? 0) +
  (params.activities?.length ?? 0) +
  (params.isFriendsOnly ? 1 : 0);
