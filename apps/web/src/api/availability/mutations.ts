import {
  DeleteOneOffWindowDocument,
  DeleteRecurringWindowsDocument,
  SaveOneOffWindowDocument,
  SaveRecurringWindowsDocument,
  SetMyClubsDocument,
} from "@pogramy/graphql-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toLocalTime } from "@/shared/lib/time";

import { graphqlRequest } from "../client";
import { myProfileQuery } from "../profile/queries";
import { type Availability, availabilityQuery } from "./queries";

interface Times {
  start: number;
  end: number;
}

export interface RecurringWindowsInput extends Times {
  weekdays: number[];
  replaceWindowIds?: string[] | null;
}

export interface OneOffWindowInput extends Times {
  date: string;
  replaceWindowId?: string | null;
}

// Every availability mutation returns the whole availability: the cache is replaced, not refetched.
const useReplaceAvailability = (playerId: string) => {
  const queryClient = useQueryClient();
  return (availability: Availability) =>
    queryClient.setQueryData(availabilityQuery(playerId).queryKey, availability);
};

export const useSaveRecurringWindows = (playerId: string) =>
  useMutation({
    mutationFn: async ({ start, end, ...input }: RecurringWindowsInput) =>
      (
        await graphqlRequest(SaveRecurringWindowsDocument, {
          input: { ...input, start: toLocalTime(start), end: toLocalTime(end) },
        })
      ).saveRecurringWindows,
    onSuccess: useReplaceAvailability(playerId),
  });

export const useDeleteRecurringWindows = (playerId: string) =>
  useMutation({
    mutationFn: async (ids: string[]) =>
      (await graphqlRequest(DeleteRecurringWindowsDocument, { ids })).deleteRecurringWindows,
    onSuccess: useReplaceAvailability(playerId),
  });

export const useSaveOneOffWindow = (playerId: string) =>
  useMutation({
    mutationFn: async ({ start, end, ...input }: OneOffWindowInput) =>
      (
        await graphqlRequest(SaveOneOffWindowDocument, {
          input: { ...input, start: toLocalTime(start), end: toLocalTime(end) },
        })
      ).saveOneOffWindow,
    onSuccess: useReplaceAvailability(playerId),
  });

export const useDeleteOneOffWindow = (playerId: string) =>
  useMutation({
    mutationFn: async (id: string) =>
      (await graphqlRequest(DeleteOneOffWindowDocument, { id })).deleteOneOffWindow,
    onSuccess: useReplaceAvailability(playerId),
  });

// The clubs also show in „Profil”, which refetches them.
export const useSetMyClubs = (playerId: string) => {
  const queryClient = useQueryClient();
  const replaceAvailability = useReplaceAvailability(playerId);
  return useMutation({
    mutationFn: async (clubIds: string[]) =>
      (await graphqlRequest(SetMyClubsDocument, { clubIds })).setMyClubs,
    onSuccess: (availability) => {
      replaceAvailability(availability);
      return queryClient.invalidateQueries({ queryKey: myProfileQuery(playerId).queryKey });
    },
  });
};
