import { MarkConversationReadDocument, SendMessageDocument } from "@pogramy/graphql-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

// A message changes the conversation, the list and possibly the limit before a reply.
export const useSendMessage = (playerId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) =>
      (await graphqlRequest(SendMessageDocument, { playerId, body })).sendMessage,
    onSuccess: () =>
      Promise.all(
        [["conversation", playerId], ["conversations"]].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
};

// The unread marks in the list and the dot at „Wiadomości” follow.
export const useMarkConversationRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (playerId: string) =>
      (await graphqlRequest(MarkConversationReadDocument, { playerId })).markConversationRead,
    onSuccess: () =>
      Promise.all(
        ["conversations", "me"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      ),
  });
};
