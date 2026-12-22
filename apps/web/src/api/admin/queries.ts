import {
  type AccountStatus,
  AdminActionsDocument,
  type AdminActionsQuery,
  AdminClubsDocument,
  type AdminClubsQuery,
  AdminContentDocument,
  type AdminContentQuery,
  AdminDemoVisitDocument,
  type AdminDemoVisitQuery,
  AdminDemoVisitsDocument,
  type AdminDemoVisitsQuery,
  AdminPlayersDocument,
  type AdminPlayersQuery,
  AdminReportDocument,
  type AdminReportQuery,
  AdminReportsDocument,
  type AdminReportsQuery,
  AdminsDocument,
  type AdminsQuery,
  type ClubSortField,
  type ContentFilter,
  type PlayerSortField,
  ReportConversationDocument,
  type ReportSortField,
  type ReportStatus,
  type SortDirection,
} from "@pogramy/graphql-client";
import { keepPreviousData, queryOptions, skipToken } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

export type {
  AccountStatus,
  AdminActionType,
  ClubSortField,
  ContentCategory,
  ContentCheckDecision,
  ContentFilter,
  PlayerSortField,
  ReportSortField,
  ReportStatus,
  SortDirection,
} from "@pogramy/graphql-client";

export type AdminReportRow = AdminReportsQuery["adminReports"]["items"][number];
export type AdminReport = AdminReportQuery["adminReport"];
export type AdminPlayerRow = AdminPlayersQuery["adminPlayers"]["items"][number];
export type AdminClub = AdminClubsQuery["adminClubs"]["items"][number];
export type AdminEntry = AdminsQuery["admins"][number];
export type AdminActionRow = AdminActionsQuery["adminActions"]["items"][number];
export type AdminContentRow = AdminContentQuery["adminContent"]["items"][number];
export type DemoVisitRow = AdminDemoVisitsQuery["adminDemoVisits"]["items"][number];
export type DemoEvent = AdminDemoVisitQuery["adminDemoVisit"][number];

interface AdminList<TSort extends string = never> {
  search?: string;
  page: number;
  pageSize?: number;
  sortBy?: TSort;
  sortDirection?: SortDirection;
}

// D-087: every list is a page of 25; the previous page stays on screen while the next one loads.
export const adminReportsQuery = (filter: AdminList<ReportSortField> & { status?: ReportStatus }) =>
  queryOptions({
    queryKey: ["admin", "reports", filter],
    queryFn: async () => (await graphqlRequest(AdminReportsDocument, filter)).adminReports,
    placeholderData: keepPreviousData,
  });

export const adminReportQuery = (id: string) =>
  queryOptions({
    queryKey: ["admin", "report", id],
    queryFn: async () => (await graphqlRequest(AdminReportDocument, { id })).adminReport,
  });

// SR-PRIV-14: every fetch is written to the audit log, so it runs only after „Pokaż kopię rozmowy”.
export const reportConversationQuery = (id: string, isOpen: boolean) =>
  queryOptions({
    queryKey: ["admin", "report", id, "conversation"],
    queryFn: isOpen
      ? async () => (await graphqlRequest(ReportConversationDocument, { id })).reportConversation
      : skipToken,
    staleTime: Infinity,
  });

export const adminPlayersQuery = (
  filter: AdminList<PlayerSortField> & { status?: AccountStatus },
) =>
  queryOptions({
    queryKey: ["admin", "players", filter],
    queryFn: async () => (await graphqlRequest(AdminPlayersDocument, filter)).adminPlayers,
    placeholderData: keepPreviousData,
  });

export const adminClubsQuery = (filter: AdminList<ClubSortField>) =>
  queryOptions({
    queryKey: ["admin", "clubs", filter],
    queryFn: async () => (await graphqlRequest(AdminClubsDocument, filter)).adminClubs,
    placeholderData: keepPreviousData,
  });

export const adminsQuery = queryOptions({
  queryKey: ["admin", "admins"],
  queryFn: async () => (await graphqlRequest(AdminsDocument)).admins,
});

export const adminActionsQuery = (filter: AdminList) =>
  queryOptions({
    queryKey: ["admin", "actions", filter],
    queryFn: async () => (await graphqlRequest(AdminActionsDocument, filter)).adminActions,
    placeholderData: keepPreviousData,
  });

// ADM-09, D-105: photos and descriptions waiting for the admin, or the model's decisions.
export const adminContentQuery = (filter: {
  filter: ContentFilter;
  page: number;
  pageSize?: number;
}) =>
  queryOptions({
    queryKey: ["admin", "content", filter],
    queryFn: async () => (await graphqlRequest(AdminContentDocument, filter)).adminContent,
    placeholderData: keepPreviousData,
  });

// ADM-10, D-112: visits to the demo account, the latest first.
export const adminDemoVisitsQuery = (filter: { page: number; pageSize?: number }) =>
  queryOptions({
    queryKey: ["admin", "demoVisits", filter],
    queryFn: async () => (await graphqlRequest(AdminDemoVisitsDocument, filter)).adminDemoVisits,
    placeholderData: keepPreviousData,
  });

export const adminDemoVisitQuery = (id: string) =>
  queryOptions({
    queryKey: ["admin", "demoVisit", id],
    queryFn: async () => (await graphqlRequest(AdminDemoVisitDocument, { id })).adminDemoVisit,
  });
