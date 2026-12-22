import {
  DeleteAccountDocument,
  RemoveProfilePhotoDocument,
  RequestDescriptionReviewDocument,
  RequestPhotoReviewDocument,
  UpdateProfileDocument,
  type UpdateProfileInput,
} from "@pogramy/graphql-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { env } from "@/shared/lib/env";

import { graphqlRequest, GraphQLRequestError } from "../client";
import { myPhotoQuery } from "./queries";

// The name, level and side show in many lists, so everything cached refetches.
export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => graphqlRequest(UpdateProfileDocument, { input }),
    onSuccess: () => queryClient.invalidateQueries(),
  });
};

// PRO-04, D-105: the rejected description goes to the admin; the form shows it waiting again.
export const useRequestDescriptionReview = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => graphqlRequest(RequestDescriptionReviewDocument),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-profile"] }),
  });
};

// PRO-05, D-105: the photo the model rejected goes to the admin; the field shows it waiting again.
export const useRequestPhotoReview = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => graphqlRequest(RequestPhotoReviewDocument),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: myPhotoQuery.queryKey }),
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

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

// PRO-05, D-108: the photo goes to its own route as a file, not through GraphQL.
export const useUploadPhoto = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (photo: Blob) => {
      const body = new FormData();
      body.append("photo", photo, "photo.jpg");
      const response = await fetch(`${env.VITE_API_URL}/api/profile/photo`, {
        method: "POST",
        credentials: "include",
        body,
      });
      if (!response.ok) {
        const answer: unknown = await response.json().catch(() => undefined);
        const code = isObject(answer) && typeof answer.code === "string" ? answer.code : undefined;
        throw new GraphQLRequestError(code, response.status);
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: myPhotoQuery.queryKey }),
  });
};

// The photo shows in many lists, so everything cached refetches.
export const useRemovePhoto = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => graphqlRequest(RemoveProfilePhotoDocument),
    onSuccess: () => queryClient.invalidateQueries(),
  });
};
