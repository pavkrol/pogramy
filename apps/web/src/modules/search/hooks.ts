import { availablePlayersSchema } from "@pogramy/validation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { availablePlayersQuery } from "@/api/search/queries";

import { countOptions, filterPlayers, filtersOf, type SlotSearchParams } from "./slot-search";

// GAME-01: validates the slot like the API, fetches once per slot and clubs, filters locally (D-071).
export const useSlotResults = (params: SlotSearchParams) => {
  const { date, start, end, clubIds } = params;
  const isSlotComplete = date !== undefined && start !== undefined && end !== undefined;
  const check = availablePlayersSchema.safeParse({ date, start, end });
  const search = check.success
    ? { date: check.data.date, start: check.data.start, end: check.data.end, clubIds }
    : undefined;
  const results = useQuery({ ...availablePlayersQuery(search), placeholderData: keepPreviousData });
  const all = search ? (results.data ?? []) : [];
  const filters = filtersOf(params);

  return {
    search,
    slotError: isSlotComplete && !check.success ? check.error.issues[0]?.message : undefined,
    isLoading: results.isLoading,
    error: results.error,
    players: filterPlayers(all, filters),
    counts: search && results.data ? countOptions(all, filters) : undefined,
  };
};
