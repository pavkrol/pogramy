import { SendInvitationDocument } from "@pogramy/graphql-client";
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
