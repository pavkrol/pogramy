import {
  ConversationDocument,
  ConversationEntriesAfterDocument,
  type ConversationQuery,
  ConversationsDocument,
  type ConversationsQuery,
} from "@pogramy/graphql-client";
import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

export type ConversationSummary = ConversationsQuery["conversations"][number];
export type Conversation = ConversationQuery["conversation"];
export type ConversationEntry = Conversation["entries"]["entries"][number];

// MSG-03
export const conversationsQuery = queryOptions({
  queryKey: ["conversations"],
  queryFn: async () => (await graphqlRequest(ConversationsDocument)).conversations,
  staleTime: 10_000,
});

// MSG-02, D-081: the newest 20 entries first; each next page holds older ones.
export const conversationQuery = (playerId: string) =>
  infiniteQueryOptions({
    queryKey: ["conversation", playerId],
    queryFn: async ({ pageParam }) =>
      (await graphqlRequest(ConversationDocument, { playerId, before: pageParam })).conversation,
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.entries.olderCursor,
  });

// D-081: an open conversation asks every 5 s only for what came after its newest entry.
export const entriesAfterQuery = (playerId: string, after: string | null) =>
  queryOptions({
    queryKey: ["conversation", playerId, "after", after],
    queryFn: async () =>
      after
        ? (await graphqlRequest(ConversationEntriesAfterDocument, { playerId, after })).conversation
            .entriesAfter
        : [],
    enabled: after !== null,
    refetchInterval: 5_000,
  });
