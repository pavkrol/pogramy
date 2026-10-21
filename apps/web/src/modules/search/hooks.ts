import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { availablePlayersQuery, clubPlayersQuery } from "@/api/search/queries";

import {
  countOptions,
  filterPlayers,
  filtersOf,
  type PlayerFilterParams,
} from "./lib/player-filters";
import { checkSlot, type SlotSearchParams } from "./lib/slot-search";

// GAME-01: validates the slot like the API, fetches once per slot and clubs, filters locally (D-071).
export const useSlotResults = (params: SlotSearchParams) => {
  const { date, start, end, isWholeDay, clubIds } = params;
  const isSlotComplete =
    date !== undefined && (isWholeDay === true || (start !== undefined && end !== undefined));
  const check = checkSlot(params);
  const search = isSlotComplete && check.slot ? { ...check.slot, clubIds } : undefined;
  const results = useQuery({ ...availablePlayersQuery(search), placeholderData: keepPreviousData });
  const all = search ? (results.data ?? []) : [];
  const filters = filtersOf(params);

  return {
    search,
    slotError: isSlotComplete ? check.error : undefined,
    isLoading: results.isLoading,
    error: results.error,
    players: filterPlayers(all, filters),
    counts: search && results.data ? countOptions(all, filters) : undefined,
  };
};

// GAME-02: fetches once per club choice, filters locally (D-073).
export const useClubPlayerResults = (params: PlayerFilterParams) => {
  const results = useQuery({
    ...clubPlayersQuery(params.clubIds),
    placeholderData: keepPreviousData,
  });
  const all = results.data ?? [];
  const filters = filtersOf(params);

  return {
    isLoading: results.isLoading,
    error: results.error,
    players: filterPlayers(all, filters),
    counts: results.data ? countOptions(all, filters) : undefined,
  };
};
