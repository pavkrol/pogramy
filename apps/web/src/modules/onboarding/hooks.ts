import {
  ClubsDocument,
  CompleteOnboardingDocument,
  type CompleteOnboardingInput,
} from "@pogramy/graphql-client";
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";

import { graphqlRequest } from "@/shared/lib/graphql";
import { meQuery } from "@/shared/session/me";

export const clubsQuery = queryOptions({
  queryKey: ["clubs"],
  queryFn: async () => (await graphqlRequest(ClubsDocument)).clubs,
  staleTime: 5 * 60_000,
});

export const useCompleteOnboarding = (playerId: string) => {
  const queryClient = useQueryClient();
  const { queryKey } = meQuery(playerId);

  return useMutation({
    mutationFn: (input: CompleteOnboardingInput) =>
      graphqlRequest(CompleteOnboardingDocument, { input }),
    // The route guards read the cached profile, so it must say "completed" before the next navigation.
    onSuccess: () => {
      queryClient.setQueryData(queryKey, (me) => me && { ...me, onboardingCompleted: true });
      return queryClient.invalidateQueries({ queryKey });
    },
  });
};
