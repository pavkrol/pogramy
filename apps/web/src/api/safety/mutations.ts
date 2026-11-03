import {
  BlockPlayerDocument,
  ReportPlayerDocument,
  type ReportPlayerInput,
  UnblockPlayerDocument,
} from "@pogramy/graphql-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

// A block changes profiles, conversations, invitations and every search, so everything refetches.
export const useBlockPlayer = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (playerId: string) =>
      (await graphqlRequest(BlockPlayerDocument, { playerId })).block,
    onSuccess: () => queryClient.invalidateQueries(),
  });
};

export const useUnblockPlayer = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (playerId: string) =>
      (await graphqlRequest(UnblockPlayerDocument, { playerId })).unblock,
    onSuccess: () => queryClient.invalidateQueries(),
  });
};

// SEC-02: nothing on screen changes after a report.
export const useReportPlayer = () =>
  useMutation({
    mutationFn: async (input: ReportPlayerInput) =>
      (await graphqlRequest(ReportPlayerDocument, { input })).reportPlayer,
  });
