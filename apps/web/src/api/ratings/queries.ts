import {
  AbsencesDocument,
  type AbsencesQuery,
  type LevelAssessment,
  PendingRatingsDocument,
  type PendingRatingsQuery,
  type PlayerStatsFragment,
} from "@pogramy/graphql-client";
import { queryOptions } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

export type { LevelAssessment, PlayerStatsFragment as PlayerStats };
export type PendingRating = PendingRatingsQuery["pendingRatings"][number];

// SYS-03, D-091: the earliest finished game first.
export const pendingRatingsQuery = queryOptions({
  queryKey: ["ratings", "pending"],
  queryFn: async () => (await graphqlRequest(PendingRatingsDocument)).pendingRatings,
  staleTime: 30_000,
});

export type Absence = AbsencesQuery["absences"][number];

// GAME-13, D-092
export const absencesQuery = queryOptions({
  queryKey: ["ratings", "absences"],
  queryFn: async () => (await graphqlRequest(AbsencesDocument)).absences,
  staleTime: 30_000,
});
