import {
  DeleteAccountDocument,
  UpdateProfileDocument,
  type UpdateProfileInput,
} from "@pogramy/graphql-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

// The name, level and side show in many lists, so everything cached refetches.
export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => graphqlRequest(UpdateProfileDocument, { input }),
    onSuccess: () => queryClient.invalidateQueries(),
  });
};

// ACC-06: the server ends every session, so nothing cached may outlive the account.
export const useDeleteAccount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (displayName: string) => graphqlRequest(DeleteAccountDocument, { displayName }),
    onSuccess: () => queryClient.clear(),
  });
};
