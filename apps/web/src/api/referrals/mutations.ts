import {
  AcceptReferralAsFriendDocument,
  RegenerateReferralLinkDocument,
} from "@pogramy/graphql-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { graphqlRequest } from "../client";
import { referralLinkQuery } from "./queries";

// REF-02: the new link replaces the cached one.
export const useRegenerateReferralLink = (playerId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (await graphqlRequest(RegenerateReferralLinkDocument)).regenerateReferralLink,
    onSuccess: (link) => queryClient.setQueryData(referralLinkQuery(playerId).queryKey, link),
  });
};

// A sent request shows in „Znajomi”, so everything refetches.
export const useAcceptReferralAsFriend = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (token: string) =>
      (await graphqlRequest(AcceptReferralAsFriendDocument, { token })).acceptReferralAsFriend,
    onSuccess: () => queryClient.invalidateQueries(),
  });
};
