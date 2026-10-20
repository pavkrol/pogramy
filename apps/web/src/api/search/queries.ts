import { AvailablePlayersDocument, type AvailablePlayersQuery } from "@pogramy/graphql-client";
import { queryOptions, skipToken } from "@tanstack/react-query";

import { toLocalTime } from "@/shared/lib/time";

import { graphqlRequest } from "../client";

export type AvailablePlayer = AvailablePlayersQuery["availablePlayers"][number];

export interface SlotSearch {
  date: string;
  start?: number;
  end?: number;
  clubIds?: string[];
}

// Without a complete slot the query stays idle.
export const availablePlayersQuery = (search: SlotSearch | undefined) =>
  queryOptions({
    queryKey: ["available-players", search ?? null],
    queryFn: search
      ? async () =>
          (
            await graphqlRequest(AvailablePlayersDocument, {
              input: {
                date: search.date,
                start: search.start === undefined ? undefined : toLocalTime(search.start),
                end: search.end === undefined ? undefined : toLocalTime(search.end),
                clubIds: search.clubIds,
              },
            })
          ).availablePlayers
      : skipToken,
    staleTime: 30_000,
  });
