import {
  DeleteOneOffWindowDocument,
  DeleteRecurringWindowsDocument,
  SaveOneOffWindowDocument,
  SaveRecurringWindowsDocument,
  SetMyClubsDocument,
} from "@pogramy/graphql-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { availabilityQuery } from "@/shared/availability/availability-query";
import { toLocalTime } from "@/shared/availability/time";
import { graphqlRequest } from "@/shared/lib/graphql";

import type { Availability } from "./terms";

interface Times {
  start: number;
  end: number;
}

export interface RecurringInput extends Times {
  weekdays: number[];
  replaceWindowIds?: string[] | null;
}

export interface OneOffInput extends Times {
  date: string;
  replaceWindowId?: string | null;
}

// Every mutation returns the whole availability, so the cache is replaced instead of refetched.
export const useAvailabilityMutations = (playerId: string) => {
  const queryClient = useQueryClient();
  const onSuccess = (availability: Availability) =>
    queryClient.setQueryData(availabilityQuery(playerId).queryKey, availability);

  return {
    saveRecurring: useMutation({
      mutationFn: async ({ start, end, ...input }: RecurringInput) =>
        (
          await graphqlRequest(SaveRecurringWindowsDocument, {
            input: { ...input, start: toLocalTime(start), end: toLocalTime(end) },
          })
        ).saveRecurringWindows,
      onSuccess,
    }),
    deleteRecurring: useMutation({
      mutationFn: async (ids: string[]) =>
        (await graphqlRequest(DeleteRecurringWindowsDocument, { ids })).deleteRecurringWindows,
      onSuccess,
    }),
    saveOneOff: useMutation({
      mutationFn: async ({ start, end, ...input }: OneOffInput) =>
        (
          await graphqlRequest(SaveOneOffWindowDocument, {
            input: { ...input, start: toLocalTime(start), end: toLocalTime(end) },
          })
        ).saveOneOffWindow,
      onSuccess,
    }),
    deleteOneOff: useMutation({
      mutationFn: async (id: string) =>
        (await graphqlRequest(DeleteOneOffWindowDocument, { id })).deleteOneOffWindow,
      onSuccess,
    }),
    setClubs: useMutation({
      mutationFn: async (clubIds: string[]) =>
        (await graphqlRequest(SetMyClubsDocument, { clubIds })).setMyClubs,
      onSuccess,
    }),
  };
};

export type AvailabilityMutations = ReturnType<typeof useAvailabilityMutations>;
