import {
  AcceptInvitationDocument,
  DeclineInvitationDocument,
  MarkInvitationsSeenDocument,
  SendInvitationDocument,
} from "@pogramy/graphql-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toLocalTime } from "@/shared/lib/time";

import { graphqlRequest } from "../client";

export interface InvitationInput {
  inviteeId: string;
  clubId: string;
  date: string;
  start: number;
  end: number;
}

// The slot search shows who already has a pending invitation, so its results are refetched.
export const useSendInvitation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ start, end, ...input }: InvitationInput) =>
      (
        await graphqlRequest(SendInvitationDocument, {
          input: { ...input, start: toLocalTime(start), end: toLocalTime(end) },
        })
      ).sendInvitation,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["available-players"] }),
  });
};

// An answer changes the schedule, the lists, the search and the dot in the menu.
const useRefreshAfterAnswer = () => {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      ["invitations", "available-players", "me"].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] }),
      ),
    );
};

export const useAcceptInvitation = () => {
  const refresh = useRefreshAfterAnswer();
  return useMutation({
    mutationFn: async (id: string) =>
      (await graphqlRequest(AcceptInvitationDocument, { id })).acceptInvitation,
    onSuccess: refresh,
  });
};

export const useDeclineInvitation = () => {
  const refresh = useRefreshAfterAnswer();
  return useMutation({
    mutationFn: async (id: string) =>
      (await graphqlRequest(DeclineInvitationDocument, { id })).declineInvitation,
    onSuccess: refresh,
  });
};

// D-078: the list keeps showing „Nowe” for this visit; only the dot in the menu refreshes.
export const useMarkInvitationsSeen = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) =>
      (await graphqlRequest(MarkInvitationsSeenDocument, { ids })).markInvitationsSeen,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["me"] }),
  });
};
