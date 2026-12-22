import {
  ApproveDescriptionDocument,
  ApprovePhotoDocument,
  BlockNoShowDisputesDocument,
  type ClubInput,
  ConfirmReportDocument,
  type ContentCategory,
  CreateClubDocument,
  DeletePlayerDocument,
  GrantAdminDocument,
  RejectDescriptionDocument,
  RejectPhotoDocument,
  RejectReportDocument,
  type ReportDecisionInput,
  RestorePlayerDocument,
  RevokeAdminDocument,
  SetClubActiveDocument,
  SuspendPlayerDocument,
  type SuspendPlayerInput,
  UnblockNoShowDisputesDocument,
  UpdateClubDocument,
} from "@pogramy/graphql-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

// Every admin action changes several lists and the alerts at „Admin”, so they all refetch.
const useAdminMutation = <TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all(
        [["admin"], ["me"]].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      ),
  });
};

export const useDecideReport = () =>
  useAdminMutation(
    async ({
      id,
      decision,
      input,
    }: {
      id: string;
      decision: "confirm" | "reject";
      input: ReportDecisionInput;
    }) =>
      decision === "confirm"
        ? (await graphqlRequest(ConfirmReportDocument, { id, input })).confirmReport
        : (await graphqlRequest(RejectReportDocument, { id, input })).rejectReport,
  );

export const useSuspendPlayer = () =>
  useAdminMutation(
    async ({ id, input }: { id: string; input: SuspendPlayerInput }) =>
      (await graphqlRequest(SuspendPlayerDocument, { id, input })).suspendPlayer,
  );

export const useRestorePlayer = () =>
  useAdminMutation(
    async (id: string) => (await graphqlRequest(RestorePlayerDocument, { id })).restorePlayer,
  );

export const useGrantAdmin = () =>
  useAdminMutation(
    async (playerId: string) => (await graphqlRequest(GrantAdminDocument, { playerId })).grantAdmin,
  );

export const useRevokeAdmin = () =>
  useAdminMutation(
    async (playerId: string) =>
      (await graphqlRequest(RevokeAdminDocument, { playerId })).revokeAdmin,
  );

export const useSaveClub = () =>
  useAdminMutation(async ({ id, input }: { id?: string; input: ClubInput }) =>
    id
      ? (await graphqlRequest(UpdateClubDocument, { id, input })).updateClub
      : (await graphqlRequest(CreateClubDocument, { input })).createClub,
  );

export const useSetClubActive = () =>
  useAdminMutation(
    async ({ id, active }: { id: string; active: boolean }) =>
      (await graphqlRequest(SetClubActiveDocument, { id, active })).setClubActive,
  );

// ADM-04, D-092
export const useSetNoShowDisputesBlocked = () =>
  useAdminMutation(async ({ playerId, isBlocked }: { playerId: string; isBlocked: boolean }) =>
    isBlocked
      ? (await graphqlRequest(BlockNoShowDisputesDocument, { playerId })).blockNoShowDisputes
      : (await graphqlRequest(UnblockNoShowDisputesDocument, { playerId })).unblockNoShowDisputes,
  );

export const useDeletePlayer = () =>
  useAdminMutation(
    async ({ id, displayName }: { id: string; displayName: string }) =>
      (await graphqlRequest(DeletePlayerDocument, { id, displayName })).deletePlayer,
  );

// ADM-09, D-108
// ADM-09, D-105: a rejection carries the category the owner sees.
export const useReviewPhoto = () =>
  useAdminMutation(
    async ({
      id,
      category,
      message,
    }: {
      id: string;
      category?: ContentCategory;
      message?: string;
    }) =>
      category
        ? (await graphqlRequest(RejectPhotoDocument, { id, category, message })).rejectPhoto
        : (await graphqlRequest(ApprovePhotoDocument, { id })).approvePhoto,
  );

// ADM-09, D-105: a rejection carries the category the owner sees.
export const useReviewDescription = () =>
  useAdminMutation(
    async ({
      id,
      category,
      message,
    }: {
      id: string;
      category?: ContentCategory;
      message?: string;
    }) =>
      category
        ? (await graphqlRequest(RejectDescriptionDocument, { id, category, message }))
            .rejectDescription
        : (await graphqlRequest(ApproveDescriptionDocument, { id })).approveDescription,
  );
