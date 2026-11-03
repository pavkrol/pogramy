import {
  AvailablePlayersDocument,
  type AvailablePlayersQuery,
  ClubPlayersDocument,
  type ClubPlayersQuery,
  FreeTogetherDocument,
  type FreeTogetherQuery,
} from "@pogramy/graphql-client";
import { queryOptions, skipToken } from "@tanstack/react-query";

import { toLocalTime } from "@/shared/lib/time";

import { graphqlRequest } from "../client";

export type AvailablePlayer = AvailablePlayersQuery["availablePlayers"][number];
export type ClubPlayer = ClubPlayersQuery["clubPlayers"][number];
export type FreeTime = FreeTogetherQuery["freeTogether"][number];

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

// GAME-02: no clubs = all of the viewer's clubs (D-073).
export const clubPlayersQuery = (clubIds: string[] | undefined) =>
  queryOptions({
    queryKey: ["club-players", clubIds ?? null],
    queryFn: async () =>
      (await graphqlRequest(ClubPlayersDocument, { input: { clubIds } })).clubPlayers,
    staleTime: 30_000,
  });

// D-085: the viewer's free time on the timeline and how many visible players are free then too.
export const freeTogetherQuery = (from: string, to: string) =>
  queryOptions({
    queryKey: ["free-together", from, to],
    queryFn: async () => (await graphqlRequest(FreeTogetherDocument, { from, to })).freeTogether,
    staleTime: 30_000,
  });
