import {
  CancelFriendRequestDocument,
  FollowDocument,
  RemoveFriendDocument,
  RespondToFriendRequestDocument,
  SendFriendRequestDocument,
  UnfollowDocument,
} from "@pogramy/graphql-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

// Relationships change profiles, lists, conversations and every search, so everything refetches.
const useRelationshipMutation = <T>(mutationFn: (variables: T) => Promise<unknown>) => {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => queryClient.invalidateQueries() });
};

export const useSendFriendRequest = () =>
  useRelationshipMutation((playerId: string) =>
    graphqlRequest(SendFriendRequestDocument, { playerId }),
  );

export const useRespondToFriendRequest = () =>
  useRelationshipMutation(({ id, accept }: { id: string; accept: boolean }) =>
    graphqlRequest(RespondToFriendRequestDocument, { id, accept }),
  );

export const useCancelFriendRequest = () =>
  useRelationshipMutation((id: string) => graphqlRequest(CancelFriendRequestDocument, { id }));

export const useRemoveFriend = () =>
  useRelationshipMutation((playerId: string) => graphqlRequest(RemoveFriendDocument, { playerId }));

export const useFollow = () =>
  useRelationshipMutation((playerId: string) => graphqlRequest(FollowDocument, { playerId }));

export const useUnfollow = () =>
  useRelationshipMutation((playerId: string) => graphqlRequest(UnfollowDocument, { playerId }));
