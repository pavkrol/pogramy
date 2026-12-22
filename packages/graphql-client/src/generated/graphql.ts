/* eslint-disable */
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
import type { DocumentTypeDecoration } from '@graphql-typed-document-node/core';
/** Admin view of an account's state (D-087). */
export type AccountStatus =
  | 'ACTIVE'
  | 'DELETED'
  /** Signed up, onboarding not completed yet (D-024). */
  | 'ONBOARDING'
  | 'SUSPENDED';

/** What a player wants to play (D-093). „Mecze”, „Treningi”, „Turnieje” (ranked by PZP). */
export type Activity =
  | 'MATCH'
  | 'TOURNAMENT'
  | 'TRAINING';

/** Audit log entries (D-087). */
export type AdminActionType =
  | 'ADMIN_GRANTED'
  | 'ADMIN_REVOKED'
  | 'CLUB_CREATED'
  | 'CLUB_HIDDEN'
  | 'CLUB_SHOWN'
  | 'CLUB_UPDATED'
  | 'DESCRIPTION_APPROVED'
  | 'DESCRIPTION_REJECTED'
  | 'NO_SHOW_DISPUTES_BLOCKED'
  | 'NO_SHOW_DISPUTES_UNBLOCKED'
  | 'PHOTO_APPROVED'
  | 'PHOTO_REJECTED'
  | 'PLAYER_DELETED'
  | 'PLAYER_RESTORED'
  | 'PLAYER_SUSPENDED'
  | 'REPORT_CONFIRMED'
  | 'REPORT_CONVERSATION_VIEWED'
  | 'REPORT_REJECTED';

export type AttendanceCheckKind =
  | 'INVITEE_RATES_INVITER'
  | 'INVITER_RATES_INVITEE';

export type AttendanceCheckStatus =
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REQUESTED'
  | 'SUBMITTED'
  | 'VOIDED';

export type AvailablePlayersInput = {
  /** Only the viewer's own clubs. */
  clubIds?: Array<string | number> | null | undefined;
  date: string;
  end?: string | null | undefined;
  start?: string | null | undefined;
};

export type ClubInput = {
  address?: string | null | undefined;
  city: string;
  name: string;
};

/**
 * The slot follows the one-off window rules (D-068). Without start and end: the whole day. Without
 * clubIds: all of the viewer's clubs.
 */
export type ClubPlayersInput = {
  /** Only the viewer's own clubs. */
  clubIds?: Array<string | number> | null | undefined;
};

export type ClubSortField =
  | 'CITY'
  | 'NAME'
  | 'PLAYERS'
  | 'STATUS';

export type CompleteOnboardingInput = {
  activities?: Array<Activity>;
  /** Trimmed; empty means none (D-102). */
  bio?: string | null | undefined;
  clubIds: Array<string | number>;
  displayName: string;
  level: PlayerLevel;
  /** First day of a month, not in the future. */
  playingSince: string;
  preferredSide: PreferredSide;
};

/** Why content breaks the rules; the owner sees a fixed message for each (D-105). */
export type ContentCategory =
  | 'ADVERTISING'
  | 'CONTACT'
  | 'HARASSMENT'
  | 'HATE'
  | 'OTHER'
  | 'SEXUAL'
  | 'VIOLENCE'
  | 'VULGAR';

/** The model's answer on profile content (D-105). */
export type ContentCheckDecision =
  | 'ALLOW'
  | 'REJECT'
  | 'REVIEW';

/** ADM-09: the admin's queue, or the model's decisions of the last 30 days (D-105). */
export type ContentFilter =
  | 'APPROVED_BY_MODEL'
  | 'REJECTED_BY_MODEL'
  | 'TO_REVIEW';

/** A photo or a description in the admin's „Treści” (ADM-09). */
export type ContentKind =
  | 'DESCRIPTION'
  | 'PHOTO';

/** Profile content waits for the model (`PENDING`) or the admin (`IN_REVIEW`); other players see only an approved one (D-105, D-108). */
export type ContentStatus =
  | 'APPROVED'
  | 'IN_REVIEW'
  | 'PENDING'
  | 'REJECTED';

/** Demo account activity (D-112). */
export type DemoEventKind =
  | 'MUTATION'
  | 'SIGN_IN';

export type FriendRequestStatus =
  | 'ACCEPTED'
  | 'CANCELLED'
  | 'DECLINED'
  | 'PENDING';

export type InvitationBox =
  /** Invitations I received. */
  | 'RECEIVED'
  /** Invitations I sent. */
  | 'SENT';

export type InvitationReason =
  | 'ACCOUNT_CLOSED'
  | 'BLOCKED'
  | 'BY_INVITEE'
  | 'BY_INVITER'
  | 'RESCHEDULED'
  | 'SLOT_FILLED'
  | 'SLOT_TAKEN';

export type InvitationStatus =
  | 'ACCEPTED'
  | 'CANCELLED'
  | 'DECLINED'
  | 'EXPIRED'
  | 'PENDING';

/** The level compared with what the rated player declared (D-091). */
export type LevelAssessment =
  | 'CORRECT'
  | 'SHOULD_BE_HIGHER'
  | 'SHOULD_BE_LOWER';

/** Interface and email language (D-104). */
export type Locale =
  | 'EN'
  | 'PL';

/** Whether the viewer can dispute a no-show now (D-092). */
export type NoShowDisputeAvailability =
  | 'AVAILABLE'
  /** An admin turned the player's disputes off. */
  | 'BLOCKED'
  /** Five disputes in the last 30 days; see `nextDisputeAt`. */
  | 'LIMIT_REACHED';

/** What a notification reports (D-096). NEW_MESSAGE goes out by email only and is never listed. */
export type NotificationEvent =
  | 'DESCRIPTION_APPROVED'
  | 'DESCRIPTION_REJECTED'
  | 'FRIEND_REQUEST_ACCEPTED'
  /** In the app only, no email (D-101). */
  | 'FRIEND_REQUEST_RECEIVED'
  | 'GAME_CANCELLED'
  | 'GAME_REMINDER'
  | 'INVITATION_ACCEPTED'
  | 'INVITATION_DECLINED'
  | 'INVITATION_RECEIVED'
  /** A pending invitation taken back, also by „Mam komplet”, a block or a closed account. */
  | 'INVITATION_WITHDRAWN'
  | 'MARKED_ABSENT'
  | 'NEW_MESSAGE'
  | 'PHOTO_APPROVED'
  | 'PHOTO_REJECTED'
  | 'RATING_REQUEST'
  | 'REPORT_RESOLVED';

/** Notification types (D-052). RATING_REQUEST and MARKED_ABSENT cannot be turned off (D-053). Sign-in emails are not notifications. */
export type NotificationType =
  /** D-051. */
  | 'FORGOTTEN_PARTNER'
  | 'FRIEND_REQUEST_ACCEPTED'
  | 'FRIEND_REQUEST_RECEIVED'
  /** Arranged game reminder, 2 h before the slot. */
  | 'GAME_REMINDER'
  /** Accepted, or declined (including SLOT_TAKEN). */
  | 'INVITATION_ANSWERED'
  | 'INVITATION_CANCELLED'
  | 'INVITATION_MESSAGE'
  | 'INVITATION_RECEIVED'
  | 'INVITATION_RESCHEDULED'
  /** Marked as absent, with the „To pomyłka" action (D-032). */
  | 'MARKED_ABSENT'
  | 'RATING_REQUEST';

/** Declared by the player, lowest to highest (D-065). */
export type PlayerLevel =
  | 'A'
  | 'B2_B1'
  | 'C1_B3'
  | 'C3_C2'
  | 'D';

export type PlayerSortField =
  | 'CREATED_AT'
  | 'EMAIL'
  | 'NAME'
  | 'STATUS';

export type PreferredSide =
  | 'BOTH'
  | 'LEFT'
  | 'RIGHT';

/** How the viewer relates to another player. */
export type Relationship =
  | 'FRIEND'
  | 'FRIEND_REQUEST_RECEIVED'
  | 'FRIEND_REQUEST_SENT'
  | 'NONE';

/** SEC-02, D-086. */
export type ReportCategory =
  | 'FAKE_ACCOUNT'
  | 'HARASSMENT'
  | 'OTHER'
  | 'SPAM';

/** D-087: the note stays in the panel; the message goes to the reporter with the notifications module. */
export type ReportDecisionInput = {
  adminNote: string;
  reporterMessage?: string | null | undefined;
};

export type ReportPlayerInput = {
  /** At most 500 characters; required for OTHER (D-086). */
  body?: string | null | undefined;
  category: ReportCategory;
  /** Set when reporting from a conversation; its content is attached (SEC-02). */
  fromConversation?: boolean | null | undefined;
  playerId: string | number;
};

export type ReportSortField =
  | 'CREATED_AT'
  | 'REPORTED'
  | 'STATUS';

/** D-087: CONFIRMED — the player broke the rules; REJECTED — no violation. */
export type ReportStatus =
  | 'CONFIRMED'
  | 'OPEN'
  | 'REJECTED';

export type ReportType =
  | 'ABUSE'
  | 'NO_SHOW_DISPUTE';

export type Role =
  | 'ADMIN'
  | 'PLAYER';

/** Times as in SaveRecurringWindowsInput. */
export type SaveOneOffWindowInput = {
  date: string;
  end: string;
  replaceWindowId?: string | number | null | undefined;
  start: string;
};

/** Times between 06:00 and 24:00 in 30-minute steps, at least an hour long (D-068). */
export type SaveRecurringWindowsInput = {
  end: string;
  replaceWindowIds?: Array<string | number> | null | undefined;
  start: string;
  /** ISO weekdays: 1 = Monday … 7 = Sunday. */
  weekdays: Array<number>;
};

/** A specific slot in local time (Europe/Warsaw), with the one-off window rules, at any active club (D-075, D-076). */
export type SendInvitationInput = {
  clubId: string | number;
  date: string;
  end: string;
  inviteeId: string | number;
  start: string;
};

/** Sort order of an admin list (D-087). */
export type SortDirection =
  | 'ASC'
  | 'DESC';

export type SuspendPlayerInput = {
  adminNote?: string | null | undefined;
  /** Sent to the player; required for OTHER, at most 500 characters. */
  details?: string | null | undefined;
  reason: ReportCategory;
  /** Set when suspending from a report: the report is confirmed with the note and message below. */
  reportId?: string | number | null | undefined;
  reporterMessage?: string | null | undefined;
};

/** PRO-02: the whole form with the clubs; a new level counts level ratings anew (D-093, D-100). */
export type UpdateProfileInput = {
  activities: Array<Activity>;
  /** Trimmed; empty or missing removes it (D-102). */
  bio?: string | null | undefined;
  /** 1–10 active clubs; replaces the declared ones. */
  clubIds: Array<string | number>;
  displayName: string;
  level: PlayerLevel;
  playingSince: string;
  preferredSide: PreferredSide;
};

export type AdminPlayerRowFragment = { id: string, email: string | null, displayName: string, role: Role, status: AccountStatus, createdAt: string, areNoShowDisputesBlocked: boolean };

export type AdminReportRowFragment = { id: string, type: ReportType, category: ReportCategory | null, status: ReportStatus, createdAt: string, reported: { id: string, email: string | null, displayName: string }, reporter: { id: string, email: string | null, displayName: string } };

export type AdminReportsQueryVariables = Exact<{
  status?: ReportStatus | null | undefined;
  search?: string | null | undefined;
  page?: number | null | undefined;
  pageSize?: number | null | undefined;
  sortBy?: ReportSortField | null | undefined;
  sortDirection?: SortDirection | null | undefined;
}>;


export type AdminReportsQuery = { adminReports: { total: number, items: Array<{ id: string, type: ReportType, category: ReportCategory | null, status: ReportStatus, createdAt: string, reported: { id: string, email: string | null, displayName: string }, reporter: { id: string, email: string | null, displayName: string } }> } };

export type AdminReportQueryVariables = Exact<{
  id: string | number;
}>;


export type AdminReportQuery = { adminReport: { body: string | null, conversationMessageCount: number, adminNote: string | null, reporterMessage: string | null, resolvedAt: string | null, id: string, type: ReportType, category: ReportCategory | null, status: ReportStatus, createdAt: string, resolvedBy: { id: string, email: string | null } | null, attendanceCheck: { id: string, invitation: { id: string, slotStart: string, slotEnd: string, club: { id: string, name: string } } } | null, reporter: { id: string, areNoShowDisputesBlocked: boolean, recentNoShowDisputes: number, email: string | null, displayName: string, attendance: { attended: number, rated: number }, noShowDisputes: Array<{ id: string, status: ReportStatus }> }, reported: { id: string, status: AccountStatus, suspensionCount: number, email: string | null, displayName: string, reportsAgainst: Array<{ id: string, category: ReportCategory | null, status: ReportStatus, reporter: { id: string, displayName: string } }> } } };

export type ReportConversationQueryVariables = Exact<{
  id: string | number;
}>;


export type ReportConversationQuery = { reportConversation: Array<{ body: string | null, createdAt: string, author: { id: string, displayName: string } }> };

export type AdminPlayersQueryVariables = Exact<{
  status?: AccountStatus | null | undefined;
  search?: string | null | undefined;
  page?: number | null | undefined;
  pageSize?: number | null | undefined;
  sortBy?: PlayerSortField | null | undefined;
  sortDirection?: SortDirection | null | undefined;
}>;


export type AdminPlayersQuery = { adminPlayers: { total: number, items: Array<{ id: string, email: string | null, displayName: string, role: Role, status: AccountStatus, createdAt: string, areNoShowDisputesBlocked: boolean }> } };

export type AdminClubsQueryVariables = Exact<{
  search?: string | null | undefined;
  page?: number | null | undefined;
  pageSize?: number | null | undefined;
  sortBy?: ClubSortField | null | undefined;
  sortDirection?: SortDirection | null | undefined;
}>;


export type AdminClubsQuery = { adminClubs: { total: number, items: Array<{ id: string, name: string, city: string, address: string | null, active: boolean, playerCount: number }> } };

export type AdminsQueryVariables = Exact<{ [key: string]: never; }>;


export type AdminsQuery = { admins: Array<{ grantedAt: string | null, player: { id: string, email: string | null, displayName: string }, grantedBy: { id: string, displayName: string } | null }> };

export type AdminActionsQueryVariables = Exact<{
  search?: string | null | undefined;
  page?: number | null | undefined;
  pageSize?: number | null | undefined;
  sortDirection?: SortDirection | null | undefined;
}>;


export type AdminActionsQuery = { adminActions: { total: number, items: Array<{ id: string, action: AdminActionType, createdAt: string, reason: ReportCategory | null, note: string | null, changedFields: Array<string>, admin: { id: string, email: string | null }, targetPlayer: { id: string, email: string | null } | null, targetReport: { id: string, reported: { id: string, email: string | null } } | null, targetClub: { id: string, name: string } | null }> } };

export type ConfirmReportMutationVariables = Exact<{
  id: string | number;
  input: ReportDecisionInput;
}>;


export type ConfirmReportMutation = { confirmReport: { id: string, status: ReportStatus } };

export type RejectReportMutationVariables = Exact<{
  id: string | number;
  input: ReportDecisionInput;
}>;


export type RejectReportMutation = { rejectReport: { id: string, status: ReportStatus } };

export type SuspendPlayerMutationVariables = Exact<{
  id: string | number;
  input: SuspendPlayerInput;
}>;


export type SuspendPlayerMutation = { suspendPlayer: { id: string, status: AccountStatus } };

export type RestorePlayerMutationVariables = Exact<{
  id: string | number;
}>;


export type RestorePlayerMutation = { restorePlayer: { id: string, status: AccountStatus } };

export type GrantAdminMutationVariables = Exact<{
  playerId: string | number;
}>;


export type GrantAdminMutation = { grantAdmin: { grantedAt: string | null } };

export type RevokeAdminMutationVariables = Exact<{
  playerId: string | number;
}>;


export type RevokeAdminMutation = { revokeAdmin: boolean };

export type CreateClubMutationVariables = Exact<{
  input: ClubInput;
}>;


export type CreateClubMutation = { createClub: { id: string } };

export type UpdateClubMutationVariables = Exact<{
  id: string | number;
  input: ClubInput;
}>;


export type UpdateClubMutation = { updateClub: { id: string } };

export type SetClubActiveMutationVariables = Exact<{
  id: string | number;
  active: boolean;
}>;


export type SetClubActiveMutation = { setClubActive: { id: string, active: boolean } };

export type BlockNoShowDisputesMutationVariables = Exact<{
  playerId: string | number;
}>;


export type BlockNoShowDisputesMutation = { blockNoShowDisputes: { id: string, areNoShowDisputesBlocked: boolean } };

export type UnblockNoShowDisputesMutationVariables = Exact<{
  playerId: string | number;
}>;


export type UnblockNoShowDisputesMutation = { unblockNoShowDisputes: { id: string, areNoShowDisputesBlocked: boolean } };

export type DeletePlayerMutationVariables = Exact<{
  id: string | number;
  displayName: string;
}>;


export type DeletePlayerMutation = { deletePlayer: boolean };

export type AdminContentQueryVariables = Exact<{
  filter?: ContentFilter | null | undefined;
  page?: number | null | undefined;
  pageSize?: number | null | undefined;
}>;


export type AdminContentQuery = { adminContent: { total: number, items: Array<{ id: string, kind: ContentKind, text: string | null, checkDecision: ContentCheckDecision | null, checkCategories: Array<ContentCategory>, checkReason: string | null, checkAttempts: number, reviewRequestedAt: string | null, createdAt: string, decidedAt: string | null, player: { id: string, displayName: string }, photo: { url: string, thumbnailUrl: string } | null }> } };

export type ApprovePhotoMutationVariables = Exact<{
  id: string | number;
}>;


export type ApprovePhotoMutation = { approvePhoto: boolean };

export type RejectPhotoMutationVariables = Exact<{
  id: string | number;
  category: ContentCategory;
  message?: string | null | undefined;
}>;


export type RejectPhotoMutation = { rejectPhoto: boolean };

export type ApproveDescriptionMutationVariables = Exact<{
  id: string | number;
}>;


export type ApproveDescriptionMutation = { approveDescription: boolean };

export type RejectDescriptionMutationVariables = Exact<{
  id: string | number;
  category: ContentCategory;
  message?: string | null | undefined;
}>;


export type RejectDescriptionMutation = { rejectDescription: boolean };

export type AdminDemoVisitsQueryVariables = Exact<{
  page?: number | null | undefined;
  pageSize?: number | null | undefined;
}>;


export type AdminDemoVisitsQuery = { adminDemoVisits: { total: number, items: Array<{ id: string, startedAt: string, lastEventAt: string, actionCount: number, rejectedCount: number }> } };

export type AdminDemoVisitQueryVariables = Exact<{
  id: string | number;
}>;


export type AdminDemoVisitQuery = { adminDemoVisit: Array<{ id: string, kind: DemoEventKind, operation: string | null, errorCode: string | null, createdAt: string }> };

export type AvailabilityFieldsFragment = { clubs: Array<{ id: string, name: string, city: string, address: string | null }>, recurringWindows: Array<{ id: string, weekday: number, start: string, end: string }>, oneOffWindows: Array<{ id: string, date: string, start: string, end: string }> };

export type MyAvailabilityQueryVariables = Exact<{ [key: string]: never; }>;


export type MyAvailabilityQuery = { me: { id: string, availability: { clubs: Array<{ id: string, name: string, city: string, address: string | null }>, recurringWindows: Array<{ id: string, weekday: number, start: string, end: string }>, oneOffWindows: Array<{ id: string, date: string, start: string, end: string }> } } };

export type SaveRecurringWindowsMutationVariables = Exact<{
  input: SaveRecurringWindowsInput;
}>;


export type SaveRecurringWindowsMutation = { saveRecurringWindows: { clubs: Array<{ id: string, name: string, city: string, address: string | null }>, recurringWindows: Array<{ id: string, weekday: number, start: string, end: string }>, oneOffWindows: Array<{ id: string, date: string, start: string, end: string }> } };

export type DeleteRecurringWindowsMutationVariables = Exact<{
  ids: Array<string | number> | string | number;
}>;


export type DeleteRecurringWindowsMutation = { deleteRecurringWindows: { clubs: Array<{ id: string, name: string, city: string, address: string | null }>, recurringWindows: Array<{ id: string, weekday: number, start: string, end: string }>, oneOffWindows: Array<{ id: string, date: string, start: string, end: string }> } };

export type SaveOneOffWindowMutationVariables = Exact<{
  input: SaveOneOffWindowInput;
}>;


export type SaveOneOffWindowMutation = { saveOneOffWindow: { clubs: Array<{ id: string, name: string, city: string, address: string | null }>, recurringWindows: Array<{ id: string, weekday: number, start: string, end: string }>, oneOffWindows: Array<{ id: string, date: string, start: string, end: string }> } };

export type DeleteOneOffWindowMutationVariables = Exact<{
  id: string | number;
}>;


export type DeleteOneOffWindowMutation = { deleteOneOffWindow: { clubs: Array<{ id: string, name: string, city: string, address: string | null }>, recurringWindows: Array<{ id: string, weekday: number, start: string, end: string }>, oneOffWindows: Array<{ id: string, date: string, start: string, end: string }> } };

export type SetMyClubsMutationVariables = Exact<{
  clubIds: Array<string | number> | string | number;
}>;


export type SetMyClubsMutation = { setMyClubs: { clubs: Array<{ id: string, name: string, city: string, address: string | null }>, recurringWindows: Array<{ id: string, weekday: number, start: string, end: string }>, oneOffWindows: Array<{ id: string, date: string, start: string, end: string }> } };

export type ClubsQueryVariables = Exact<{ [key: string]: never; }>;


export type ClubsQuery = { clubs: Array<{ id: string, name: string, city: string, address: string | null }> };

export type SendInvitationMutationVariables = Exact<{
  input: SendInvitationInput;
}>;


export type SendInvitationMutation = { sendInvitation: { id: string, status: InvitationStatus } };

export type InvitationCardFragment = { id: string, status: InvitationStatus, reason: InvitationReason | null, cancellationMessage: string | null, slotStart: string, slotEnd: string, isNew: boolean, club: { id: string, name: string }, inviter: { id: string, displayName: string, level: PlayerLevel | null, photo: { thumbnailUrl: string } | null }, invitee: { id: string, displayName: string, level: PlayerLevel | null, photo: { thumbnailUrl: string } | null }, myRating: { id: string, kind: AttendanceCheckKind, status: AttendanceCheckStatus } | null };

export type InvitationsQueryVariables = Exact<{
  box?: InvitationBox | null | undefined;
  status?: Array<InvitationStatus> | InvitationStatus | null | undefined;
  from?: string | null | undefined;
  to?: string | null | undefined;
}>;


export type InvitationsQuery = { invitations: Array<{ id: string, status: InvitationStatus, reason: InvitationReason | null, cancellationMessage: string | null, slotStart: string, slotEnd: string, isNew: boolean, club: { id: string, name: string }, inviter: { id: string, displayName: string, level: PlayerLevel | null, photo: { thumbnailUrl: string } | null }, invitee: { id: string, displayName: string, level: PlayerLevel | null, photo: { thumbnailUrl: string } | null }, myRating: { id: string, kind: AttendanceCheckKind, status: AttendanceCheckStatus } | null }> };

export type AcceptInvitationMutationVariables = Exact<{
  id: string | number;
}>;


export type AcceptInvitationMutation = { acceptInvitation: { id: string, status: InvitationStatus } };

export type DeclineInvitationMutationVariables = Exact<{
  id: string | number;
}>;


export type DeclineInvitationMutation = { declineInvitation: { id: string, status: InvitationStatus } };

export type MarkInvitationsSeenMutationVariables = Exact<{
  ids: Array<string | number> | string | number;
}>;


export type MarkInvitationsSeenMutation = { markInvitationsSeen: boolean };

export type CancelInvitationMutationVariables = Exact<{
  id: string | number;
  message?: string | null | undefined;
}>;


export type CancelInvitationMutation = { cancelInvitation: { id: string, status: InvitationStatus } };

export type CompleteTeamMutationVariables = Exact<{
  acceptedInvitationId: string | number;
}>;


export type CompleteTeamMutation = { completeTeam: Array<{ id: string, status: InvitationStatus }> };

export type MeQueryVariables = Exact<{ [key: string]: never; }>;


export type MeQuery = { me: { id: string, onboardingCompleted: boolean, hasNewInvitations: boolean, hasScheduleUpdates: boolean, hasUnreadMessages: boolean, hasUnreadNotifications: boolean, hasFriendRequests: boolean, locale: Locale | null, role: Role, isDemo: boolean, adminAlerts: { openReports: number, pendingClubSuggestions: number, pendingPhotos: number, descriptionsToReview: number } | null, profile: { id: string, displayName: string, photo: { thumbnailUrl: string } | null } } };

export type SetLocaleMutationVariables = Exact<{
  locale: Locale;
}>;


export type SetLocaleMutation = { setLocale: { id: string, locale: Locale | null } };

export type ConversationMessageFragment = { id: string, body: string | null, createdAt: string, author: { id: string } };

export type ConversationInvitationFragment = { id: string, status: InvitationStatus, reason: InvitationReason | null, createdAt: string, slotStart: string, slotEnd: string, inviter: { id: string, displayName: string }, club: { id: string, name: string } };

export type ConversationsQueryVariables = Exact<{ [key: string]: never; }>;


export type ConversationsQuery = { conversations: Array<{ id: string | null, lastActivityAt: string | null, hasUnread: boolean, otherPlayer: { id: string, displayName: string, isDeleted: boolean, isUnavailable: boolean, photo: { thumbnailUrl: string } | null }, lastMessage: { id: string, body: string | null, createdAt: string, author: { id: string } } | null }> };

export type ConversationQueryVariables = Exact<{
  playerId: string | number;
  before?: string | null | undefined;
}>;


export type ConversationQuery = { conversation: { id: string | null, canWrite: boolean, isWaitingForReply: boolean, otherPlayer: { id: string, displayName: string, isDeleted: boolean, isUnavailable: boolean, isBlockedByMe: boolean, photo: { thumbnailUrl: string } | null }, entries: { olderCursor: string | null, newestCursor: string | null, entries: Array<
        | { __typename: 'Invitation', id: string, status: InvitationStatus, reason: InvitationReason | null, createdAt: string, slotStart: string, slotEnd: string, inviter: { id: string, displayName: string }, club: { id: string, name: string } }
        | { __typename: 'Message', id: string, body: string | null, createdAt: string, author: { id: string } }
      > } } };

export type ConversationEntriesAfterQueryVariables = Exact<{
  playerId: string | number;
  after: string;
}>;


export type ConversationEntriesAfterQuery = { conversation: { entriesAfter: Array<
      | { __typename: 'Invitation', id: string, status: InvitationStatus, reason: InvitationReason | null, createdAt: string, slotStart: string, slotEnd: string, inviter: { id: string, displayName: string }, club: { id: string, name: string } }
      | { __typename: 'Message', id: string, body: string | null, createdAt: string, author: { id: string } }
    > } };

export type SendMessageMutationVariables = Exact<{
  playerId: string | number;
  body: string;
}>;


export type SendMessageMutation = { sendMessage: { id: string } };

export type MarkConversationReadMutationVariables = Exact<{
  playerId: string | number;
}>;


export type MarkConversationReadMutation = { markConversationRead: boolean };

export type NotificationsQueryVariables = Exact<{ [key: string]: never; }>;


export type NotificationsQuery = { notifications: Array<{ id: string, event: NotificationEvent, isRead: boolean, createdAt: string, reportedAt: string | null, player: { id: string, displayName: string } | null, invitation: { id: string, slotStart: string, slotEnd: string, club: { id: string, name: string } } | null }> };

export type MarkNotificationsReadMutationVariables = Exact<{
  ids?: Array<string | number> | string | number | null | undefined;
}>;


export type MarkNotificationsReadMutation = { markNotificationsRead: boolean };

export type NotificationSettingsQueryVariables = Exact<{ [key: string]: never; }>;


export type NotificationSettingsQuery = { me: { id: string, notificationSettings: Array<{ type: NotificationType, enabled: boolean }> } };

export type SetNotificationEnabledMutationVariables = Exact<{
  type: NotificationType;
  enabled: boolean;
}>;


export type SetNotificationEnabledMutation = { setNotificationEnabled: Array<{ type: NotificationType, enabled: boolean }> };

export type CompleteOnboardingMutationVariables = Exact<{
  input: CompleteOnboardingInput;
}>;


export type CompleteOnboardingMutation = { completeOnboarding: { id: string, onboardingCompleted: boolean } };

export type PlayerQueryVariables = Exact<{
  id: string | number;
}>;


export type PlayerQuery = { player: { id: string, displayName: string, level: PlayerLevel | null, preferredSide: PreferredSide | null, playingSince: string | null, activities: Array<Activity>, bio: string | null, relationship: Relationship | null, followedByMe: boolean, canMessage: boolean, isBlockedByMe: boolean, photo: { url: string, thumbnailUrl: string } | null, clubs: Array<{ id: string, name: string }>, recurringWindows: Array<{ weekday: number, start: string, end: string }>, attendance: { attended: number, rated: number }, levelAssessment: { correct: number, shouldBeHigher: number, shouldBeLower: number, rated: number } } | null };

export type MyProfileQueryVariables = Exact<{ [key: string]: never; }>;


export type MyProfileQuery = { me: { id: string, profile: { id: string, displayName: string, preferredSide: PreferredSide | null, level: PlayerLevel | null, playingSince: string | null, activities: Array<Activity>, bio: string | null, clubs: Array<{ id: string, name: string }> }, descriptionReview: { status: ContentStatus, text: string, rejectedCategory: ContentCategory | null, rejectionMessage: string | null, canRequestReview: boolean } | null } };

export type RequestDescriptionReviewMutationVariables = Exact<{ [key: string]: never; }>;


export type RequestDescriptionReviewMutation = { requestDescriptionReview: { id: string } };

export type RequestPhotoReviewMutationVariables = Exact<{ [key: string]: never; }>;


export type RequestPhotoReviewMutation = { requestPhotoReview: { id: string } };

export type UpdateProfileMutationVariables = Exact<{
  input: UpdateProfileInput;
}>;


export type UpdateProfileMutation = { updateProfile: { id: string } };

export type DeleteAccountMutationVariables = Exact<{
  displayName: string;
}>;


export type DeleteAccountMutation = { deleteAccount: boolean };

export type MyPhotoQueryVariables = Exact<{ [key: string]: never; }>;


export type MyPhotoQuery = { me: { id: string, profile: { id: string, photo: { url: string, thumbnailUrl: string } | null }, photoReview: { status: ContentStatus, rejectedCategory: ContentCategory | null, rejectionMessage: string | null, canRequestReview: boolean, photo: { url: string, thumbnailUrl: string } | null } | null } };

export type RemoveProfilePhotoMutationVariables = Exact<{ [key: string]: never; }>;


export type RemoveProfilePhotoMutation = { removeProfilePhoto: { id: string } };

export type PlayerStatsFragment = { level: PlayerLevel | null, attendance: { attended: number, rated: number }, levelAssessment: { correct: number, shouldBeHigher: number, shouldBeLower: number, rated: number } };

export type PendingRatingsQueryVariables = Exact<{ [key: string]: never; }>;


export type PendingRatingsQuery = { pendingRatings: Array<{ id: string, kind: AttendanceCheckKind, invitation: { id: string, status: InvitationStatus, reason: InvitationReason | null, cancellationMessage: string | null, slotStart: string, slotEnd: string, isNew: boolean, club: { id: string, name: string }, inviter: { id: string, displayName: string, level: PlayerLevel | null, photo: { thumbnailUrl: string } | null }, invitee: { id: string, displayName: string, level: PlayerLevel | null, photo: { thumbnailUrl: string } | null }, myRating: { id: string, kind: AttendanceCheckKind, status: AttendanceCheckStatus } | null }, ratedPlayer: { id: string, displayName: string, level: PlayerLevel | null, photo: { thumbnailUrl: string } | null } }> };

export type RateInviteeMutationVariables = Exact<{
  id: string | number;
  attended: boolean;
  levelAssessment?: LevelAssessment | null | undefined;
}>;


export type RateInviteeMutation = { rateInvitee: { id: string, status: AttendanceCheckStatus } };

export type RateInviterMutationVariables = Exact<{
  id: string | number;
  levelAssessment: LevelAssessment;
}>;


export type RateInviterMutation = { rateInviter: { id: string, status: AttendanceCheckStatus } };

export type AbsencesQueryVariables = Exact<{ [key: string]: never; }>;


export type AbsencesQuery = { absences: Array<{ id: string, disputeUntil: string, dispute: NoShowDisputeAvailability, nextDisputeAt: string | null, invitation: { id: string, status: InvitationStatus, reason: InvitationReason | null, cancellationMessage: string | null, slotStart: string, slotEnd: string, isNew: boolean, club: { id: string, name: string }, inviter: { id: string, displayName: string, level: PlayerLevel | null, photo: { thumbnailUrl: string } | null }, invitee: { id: string, displayName: string, level: PlayerLevel | null, photo: { thumbnailUrl: string } | null }, myRating: { id: string, kind: AttendanceCheckKind, status: AttendanceCheckStatus } | null } }> };

export type DisputeNoShowMutationVariables = Exact<{
  id: string | number;
  body: string;
  includeConversation: boolean;
}>;


export type DisputeNoShowMutation = { disputeNoShow: boolean };

export type CloseAbsenceMutationVariables = Exact<{
  id: string | number;
}>;


export type CloseAbsenceMutation = { closeAbsence: boolean };

export type ReferralLinkQueryVariables = Exact<{ [key: string]: never; }>;


export type ReferralLinkQuery = { me: { id: string, referralLink: { id: string, url: string } } };

export type ReferralPreviewQueryVariables = Exact<{
  token: string;
  isSignedIn: boolean;
}>;


export type ReferralPreviewQuery = { referral: { valid: boolean, creator: { id: string, displayName: string, level: PlayerLevel | null, preferredSide: PreferredSide | null, relationship?: Relationship | null, photo: { thumbnailUrl: string } | null } | null } };

export type RegenerateReferralLinkMutationVariables = Exact<{ [key: string]: never; }>;


export type RegenerateReferralLinkMutation = { regenerateReferralLink: { id: string, url: string } };

export type AcceptReferralAsFriendMutationVariables = Exact<{
  token: string;
}>;


export type AcceptReferralAsFriendMutation = { acceptReferralAsFriend: boolean };

export type RelatedPlayerFragment = { id: string, displayName: string, level: PlayerLevel | null, preferredSide: PreferredSide | null, photo: { thumbnailUrl: string } | null };

export type RelationshipsQueryVariables = Exact<{ [key: string]: never; }>;


export type RelationshipsQuery = { me: { id: string, friendRequests: { incoming: Array<{ id: string, sender: { id: string, displayName: string, level: PlayerLevel | null, preferredSide: PreferredSide | null, photo: { thumbnailUrl: string } | null } }>, outgoing: Array<{ id: string, receiver: { id: string, displayName: string, level: PlayerLevel | null, preferredSide: PreferredSide | null, photo: { thumbnailUrl: string } | null } }> }, friends: Array<{ id: string, displayName: string, level: PlayerLevel | null, preferredSide: PreferredSide | null, photo: { thumbnailUrl: string } | null }>, following: Array<{ id: string, displayName: string, level: PlayerLevel | null, preferredSide: PreferredSide | null, photo: { thumbnailUrl: string } | null }>, followers: Array<{ id: string, displayName: string, level: PlayerLevel | null, preferredSide: PreferredSide | null, photo: { thumbnailUrl: string } | null }> } };

export type SendFriendRequestMutationVariables = Exact<{
  playerId: string | number;
}>;


export type SendFriendRequestMutation = { sendFriendRequest: { id: string, status: FriendRequestStatus } };

export type RespondToFriendRequestMutationVariables = Exact<{
  id: string | number;
  accept: boolean;
}>;


export type RespondToFriendRequestMutation = { respondToFriendRequest: { id: string, status: FriendRequestStatus } };

export type CancelFriendRequestMutationVariables = Exact<{
  id: string | number;
}>;


export type CancelFriendRequestMutation = { cancelFriendRequest: { id: string, status: FriendRequestStatus } };

export type RemoveFriendMutationVariables = Exact<{
  playerId: string | number;
}>;


export type RemoveFriendMutation = { removeFriend: boolean };

export type FollowMutationVariables = Exact<{
  playerId: string | number;
}>;


export type FollowMutation = { follow: { id: string, followedByMe: boolean } };

export type UnfollowMutationVariables = Exact<{
  playerId: string | number;
}>;


export type UnfollowMutation = { unfollow: { id: string, followedByMe: boolean } };

export type BlockPlayerMutationVariables = Exact<{
  playerId: string | number;
}>;


export type BlockPlayerMutation = { block: { id: string, isBlockedByMe: boolean } };

export type UnblockPlayerMutationVariables = Exact<{
  playerId: string | number;
}>;


export type UnblockPlayerMutation = { unblock: { id: string, isBlockedByMe: boolean } };

export type ReportPlayerMutationVariables = Exact<{
  input: ReportPlayerInput;
}>;


export type ReportPlayerMutation = { reportPlayer: boolean };

export type AvailablePlayersQueryVariables = Exact<{
  input: AvailablePlayersInput;
}>;


export type AvailablePlayersQuery = { availablePlayers: Array<{ hasPendingInvitation: boolean, player: { id: string, displayName: string, level: PlayerLevel | null, preferredSide: PreferredSide | null, activities: Array<Activity>, relationship: Relationship | null, followedByMe: boolean, photo: { thumbnailUrl: string } | null, attendance: { attended: number, rated: number }, levelAssessment: { correct: number, shouldBeHigher: number, shouldBeLower: number, rated: number } }, free: Array<{ start: string, end: string }> }> };

export type ClubPlayersQueryVariables = Exact<{
  input: ClubPlayersInput;
}>;


export type ClubPlayersQuery = { clubPlayers: Array<{ player: { id: string, displayName: string, level: PlayerLevel | null, preferredSide: PreferredSide | null, activities: Array<Activity>, relationship: Relationship | null, followedByMe: boolean, photo: { thumbnailUrl: string } | null, clubs: Array<{ id: string, name: string }>, attendance: { attended: number, rated: number }, levelAssessment: { correct: number, shouldBeHigher: number, shouldBeLower: number, rated: number } }, recurringWindows: Array<{ weekday: number, start: string, end: string }> }> };

export type FreeTogetherQueryVariables = Exact<{
  from: string;
  to: string;
}>;


export type FreeTogetherQuery = { freeTogether: Array<{ date: string, start: string, end: string, players: number }> };

export class TypedDocumentString<TResult, TVariables>
  extends String
  implements DocumentTypeDecoration<TResult, TVariables>
{
  __apiType?: NonNullable<DocumentTypeDecoration<TResult, TVariables>['__apiType']>;
  private value: string;
  public __meta__?: Record<string, any> | undefined;

  constructor(value: string, __meta__?: Record<string, any> | undefined) {
    super(value);
    this.value = value;
    this.__meta__ = __meta__;
  }

  override toString(): string & DocumentTypeDecoration<TResult, TVariables> {
    return this.value;
  }
}
export const AdminPlayerRowFragmentDoc = new TypedDocumentString(`
    fragment AdminPlayerRow on AdminPlayer {
  id
  email
  displayName
  role
  status
  createdAt
  areNoShowDisputesBlocked
}
    `, {"fragmentName":"AdminPlayerRow"}) as unknown as TypedDocumentString<AdminPlayerRowFragment, unknown>;
export const AdminReportRowFragmentDoc = new TypedDocumentString(`
    fragment AdminReportRow on Report {
  id
  type
  category
  status
  createdAt
  reported {
    id
    email
    displayName
  }
  reporter {
    id
    email
    displayName
  }
}
    `, {"fragmentName":"AdminReportRow"}) as unknown as TypedDocumentString<AdminReportRowFragment, unknown>;
export const AvailabilityFieldsFragmentDoc = new TypedDocumentString(`
    fragment AvailabilityFields on Availability {
  clubs {
    id
    name
    city
    address
  }
  recurringWindows {
    id
    weekday
    start
    end
  }
  oneOffWindows {
    id
    date
    start
    end
  }
}
    `, {"fragmentName":"AvailabilityFields"}) as unknown as TypedDocumentString<AvailabilityFieldsFragment, unknown>;
export const InvitationCardFragmentDoc = new TypedDocumentString(`
    fragment InvitationCard on Invitation {
  id
  status
  reason
  cancellationMessage
  slotStart
  slotEnd
  isNew
  club {
    id
    name
  }
  inviter {
    id
    displayName
    photo {
      thumbnailUrl
    }
    level
  }
  invitee {
    id
    displayName
    photo {
      thumbnailUrl
    }
    level
  }
  myRating {
    id
    kind
    status
  }
}
    `, {"fragmentName":"InvitationCard"}) as unknown as TypedDocumentString<InvitationCardFragment, unknown>;
export const ConversationMessageFragmentDoc = new TypedDocumentString(`
    fragment ConversationMessage on Message {
  id
  body
  createdAt
  author {
    id
  }
}
    `, {"fragmentName":"ConversationMessage"}) as unknown as TypedDocumentString<ConversationMessageFragment, unknown>;
export const ConversationInvitationFragmentDoc = new TypedDocumentString(`
    fragment ConversationInvitation on Invitation {
  id
  status
  reason
  createdAt
  slotStart
  slotEnd
  inviter {
    id
    displayName
  }
  club {
    id
    name
  }
}
    `, {"fragmentName":"ConversationInvitation"}) as unknown as TypedDocumentString<ConversationInvitationFragment, unknown>;
export const PlayerStatsFragmentDoc = new TypedDocumentString(`
    fragment PlayerStats on Player {
  level
  attendance {
    attended
    rated
  }
  levelAssessment {
    correct
    shouldBeHigher
    shouldBeLower
    rated
  }
}
    `, {"fragmentName":"PlayerStats"}) as unknown as TypedDocumentString<PlayerStatsFragment, unknown>;
export const RelatedPlayerFragmentDoc = new TypedDocumentString(`
    fragment RelatedPlayer on Player {
  id
  displayName
  photo {
    thumbnailUrl
  }
  level
  preferredSide
}
    `, {"fragmentName":"RelatedPlayer"}) as unknown as TypedDocumentString<RelatedPlayerFragment, unknown>;
export const AdminReportsDocument = new TypedDocumentString(`
    query AdminReports($status: ReportStatus, $search: String, $page: Int, $pageSize: Int, $sortBy: ReportSortField, $sortDirection: SortDirection) {
  adminReports(
    status: $status
    search: $search
    page: $page
    pageSize: $pageSize
    sortBy: $sortBy
    sortDirection: $sortDirection
  ) {
    total
    items {
      ...AdminReportRow
    }
  }
}
    fragment AdminReportRow on Report {
  id
  type
  category
  status
  createdAt
  reported {
    id
    email
    displayName
  }
  reporter {
    id
    email
    displayName
  }
}`) as unknown as TypedDocumentString<AdminReportsQuery, AdminReportsQueryVariables>;
export const AdminReportDocument = new TypedDocumentString(`
    query AdminReport($id: ID!) {
  adminReport(id: $id) {
    ...AdminReportRow
    body
    conversationMessageCount
    adminNote
    reporterMessage
    resolvedAt
    resolvedBy {
      id
      email
    }
    attendanceCheck {
      id
      invitation {
        id
        slotStart
        slotEnd
        club {
          id
          name
        }
      }
    }
    reporter {
      id
      areNoShowDisputesBlocked
      recentNoShowDisputes
      attendance {
        attended
        rated
      }
      noShowDisputes {
        id
        status
      }
    }
    reported {
      id
      status
      suspensionCount
      reportsAgainst {
        id
        category
        status
        reporter {
          id
          displayName
        }
      }
    }
  }
}
    fragment AdminReportRow on Report {
  id
  type
  category
  status
  createdAt
  reported {
    id
    email
    displayName
  }
  reporter {
    id
    email
    displayName
  }
}`) as unknown as TypedDocumentString<AdminReportQuery, AdminReportQueryVariables>;
export const ReportConversationDocument = new TypedDocumentString(`
    query ReportConversation($id: ID!) {
  reportConversation(id: $id) {
    body
    createdAt
    author {
      id
      displayName
    }
  }
}
    `) as unknown as TypedDocumentString<ReportConversationQuery, ReportConversationQueryVariables>;
export const AdminPlayersDocument = new TypedDocumentString(`
    query AdminPlayers($status: AccountStatus, $search: String, $page: Int, $pageSize: Int, $sortBy: PlayerSortField, $sortDirection: SortDirection) {
  adminPlayers(
    status: $status
    search: $search
    page: $page
    pageSize: $pageSize
    sortBy: $sortBy
    sortDirection: $sortDirection
  ) {
    total
    items {
      ...AdminPlayerRow
    }
  }
}
    fragment AdminPlayerRow on AdminPlayer {
  id
  email
  displayName
  role
  status
  createdAt
  areNoShowDisputesBlocked
}`) as unknown as TypedDocumentString<AdminPlayersQuery, AdminPlayersQueryVariables>;
export const AdminClubsDocument = new TypedDocumentString(`
    query AdminClubs($search: String, $page: Int, $pageSize: Int, $sortBy: ClubSortField, $sortDirection: SortDirection) {
  adminClubs(
    search: $search
    page: $page
    pageSize: $pageSize
    sortBy: $sortBy
    sortDirection: $sortDirection
  ) {
    total
    items {
      id
      name
      city
      address
      active
      playerCount
    }
  }
}
    `) as unknown as TypedDocumentString<AdminClubsQuery, AdminClubsQueryVariables>;
export const AdminsDocument = new TypedDocumentString(`
    query Admins {
  admins {
    grantedAt
    player {
      id
      email
      displayName
    }
    grantedBy {
      id
      displayName
    }
  }
}
    `) as unknown as TypedDocumentString<AdminsQuery, AdminsQueryVariables>;
export const AdminActionsDocument = new TypedDocumentString(`
    query AdminActions($search: String, $page: Int, $pageSize: Int, $sortDirection: SortDirection) {
  adminActions(
    search: $search
    page: $page
    pageSize: $pageSize
    sortDirection: $sortDirection
  ) {
    total
    items {
      id
      action
      createdAt
      reason
      note
      changedFields
      admin {
        id
        email
      }
      targetPlayer {
        id
        email
      }
      targetReport {
        id
        reported {
          id
          email
        }
      }
      targetClub {
        id
        name
      }
    }
  }
}
    `) as unknown as TypedDocumentString<AdminActionsQuery, AdminActionsQueryVariables>;
export const ConfirmReportDocument = new TypedDocumentString(`
    mutation ConfirmReport($id: ID!, $input: ReportDecisionInput!) {
  confirmReport(id: $id, input: $input) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<ConfirmReportMutation, ConfirmReportMutationVariables>;
export const RejectReportDocument = new TypedDocumentString(`
    mutation RejectReport($id: ID!, $input: ReportDecisionInput!) {
  rejectReport(id: $id, input: $input) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<RejectReportMutation, RejectReportMutationVariables>;
export const SuspendPlayerDocument = new TypedDocumentString(`
    mutation SuspendPlayer($id: ID!, $input: SuspendPlayerInput!) {
  suspendPlayer(id: $id, input: $input) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<SuspendPlayerMutation, SuspendPlayerMutationVariables>;
export const RestorePlayerDocument = new TypedDocumentString(`
    mutation RestorePlayer($id: ID!) {
  restorePlayer(id: $id) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<RestorePlayerMutation, RestorePlayerMutationVariables>;
export const GrantAdminDocument = new TypedDocumentString(`
    mutation GrantAdmin($playerId: ID!) {
  grantAdmin(playerId: $playerId) {
    grantedAt
  }
}
    `) as unknown as TypedDocumentString<GrantAdminMutation, GrantAdminMutationVariables>;
export const RevokeAdminDocument = new TypedDocumentString(`
    mutation RevokeAdmin($playerId: ID!) {
  revokeAdmin(playerId: $playerId)
}
    `) as unknown as TypedDocumentString<RevokeAdminMutation, RevokeAdminMutationVariables>;
export const CreateClubDocument = new TypedDocumentString(`
    mutation CreateClub($input: ClubInput!) {
  createClub(input: $input) {
    id
  }
}
    `) as unknown as TypedDocumentString<CreateClubMutation, CreateClubMutationVariables>;
export const UpdateClubDocument = new TypedDocumentString(`
    mutation UpdateClub($id: ID!, $input: ClubInput!) {
  updateClub(id: $id, input: $input) {
    id
  }
}
    `) as unknown as TypedDocumentString<UpdateClubMutation, UpdateClubMutationVariables>;
export const SetClubActiveDocument = new TypedDocumentString(`
    mutation SetClubActive($id: ID!, $active: Boolean!) {
  setClubActive(id: $id, active: $active) {
    id
    active
  }
}
    `) as unknown as TypedDocumentString<SetClubActiveMutation, SetClubActiveMutationVariables>;
export const BlockNoShowDisputesDocument = new TypedDocumentString(`
    mutation BlockNoShowDisputes($playerId: ID!) {
  blockNoShowDisputes(playerId: $playerId) {
    id
    areNoShowDisputesBlocked
  }
}
    `) as unknown as TypedDocumentString<BlockNoShowDisputesMutation, BlockNoShowDisputesMutationVariables>;
export const UnblockNoShowDisputesDocument = new TypedDocumentString(`
    mutation UnblockNoShowDisputes($playerId: ID!) {
  unblockNoShowDisputes(playerId: $playerId) {
    id
    areNoShowDisputesBlocked
  }
}
    `) as unknown as TypedDocumentString<UnblockNoShowDisputesMutation, UnblockNoShowDisputesMutationVariables>;
export const DeletePlayerDocument = new TypedDocumentString(`
    mutation DeletePlayer($id: ID!, $displayName: String!) {
  deletePlayer(id: $id, displayName: $displayName)
}
    `) as unknown as TypedDocumentString<DeletePlayerMutation, DeletePlayerMutationVariables>;
export const AdminContentDocument = new TypedDocumentString(`
    query AdminContent($filter: ContentFilter, $page: Int, $pageSize: Int) {
  adminContent(filter: $filter, page: $page, pageSize: $pageSize) {
    total
    items {
      id
      kind
      text
      checkDecision
      checkCategories
      checkReason
      checkAttempts
      reviewRequestedAt
      createdAt
      decidedAt
      player {
        id
        displayName
      }
      photo {
        url
        thumbnailUrl
      }
    }
  }
}
    `) as unknown as TypedDocumentString<AdminContentQuery, AdminContentQueryVariables>;
export const ApprovePhotoDocument = new TypedDocumentString(`
    mutation ApprovePhoto($id: ID!) {
  approvePhoto(id: $id)
}
    `) as unknown as TypedDocumentString<ApprovePhotoMutation, ApprovePhotoMutationVariables>;
export const RejectPhotoDocument = new TypedDocumentString(`
    mutation RejectPhoto($id: ID!, $category: ContentCategory!, $message: String) {
  rejectPhoto(id: $id, category: $category, message: $message)
}
    `) as unknown as TypedDocumentString<RejectPhotoMutation, RejectPhotoMutationVariables>;
export const ApproveDescriptionDocument = new TypedDocumentString(`
    mutation ApproveDescription($id: ID!) {
  approveDescription(id: $id)
}
    `) as unknown as TypedDocumentString<ApproveDescriptionMutation, ApproveDescriptionMutationVariables>;
export const RejectDescriptionDocument = new TypedDocumentString(`
    mutation RejectDescription($id: ID!, $category: ContentCategory!, $message: String) {
  rejectDescription(id: $id, category: $category, message: $message)
}
    `) as unknown as TypedDocumentString<RejectDescriptionMutation, RejectDescriptionMutationVariables>;
export const AdminDemoVisitsDocument = new TypedDocumentString(`
    query AdminDemoVisits($page: Int, $pageSize: Int) {
  adminDemoVisits(page: $page, pageSize: $pageSize) {
    total
    items {
      id
      startedAt
      lastEventAt
      actionCount
      rejectedCount
    }
  }
}
    `) as unknown as TypedDocumentString<AdminDemoVisitsQuery, AdminDemoVisitsQueryVariables>;
export const AdminDemoVisitDocument = new TypedDocumentString(`
    query AdminDemoVisit($id: ID!) {
  adminDemoVisit(id: $id) {
    id
    kind
    operation
    errorCode
    createdAt
  }
}
    `) as unknown as TypedDocumentString<AdminDemoVisitQuery, AdminDemoVisitQueryVariables>;
export const MyAvailabilityDocument = new TypedDocumentString(`
    query MyAvailability {
  me {
    id
    availability {
      ...AvailabilityFields
    }
  }
}
    fragment AvailabilityFields on Availability {
  clubs {
    id
    name
    city
    address
  }
  recurringWindows {
    id
    weekday
    start
    end
  }
  oneOffWindows {
    id
    date
    start
    end
  }
}`) as unknown as TypedDocumentString<MyAvailabilityQuery, MyAvailabilityQueryVariables>;
export const SaveRecurringWindowsDocument = new TypedDocumentString(`
    mutation SaveRecurringWindows($input: SaveRecurringWindowsInput!) {
  saveRecurringWindows(input: $input) {
    ...AvailabilityFields
  }
}
    fragment AvailabilityFields on Availability {
  clubs {
    id
    name
    city
    address
  }
  recurringWindows {
    id
    weekday
    start
    end
  }
  oneOffWindows {
    id
    date
    start
    end
  }
}`) as unknown as TypedDocumentString<SaveRecurringWindowsMutation, SaveRecurringWindowsMutationVariables>;
export const DeleteRecurringWindowsDocument = new TypedDocumentString(`
    mutation DeleteRecurringWindows($ids: [ID!]!) {
  deleteRecurringWindows(ids: $ids) {
    ...AvailabilityFields
  }
}
    fragment AvailabilityFields on Availability {
  clubs {
    id
    name
    city
    address
  }
  recurringWindows {
    id
    weekday
    start
    end
  }
  oneOffWindows {
    id
    date
    start
    end
  }
}`) as unknown as TypedDocumentString<DeleteRecurringWindowsMutation, DeleteRecurringWindowsMutationVariables>;
export const SaveOneOffWindowDocument = new TypedDocumentString(`
    mutation SaveOneOffWindow($input: SaveOneOffWindowInput!) {
  saveOneOffWindow(input: $input) {
    ...AvailabilityFields
  }
}
    fragment AvailabilityFields on Availability {
  clubs {
    id
    name
    city
    address
  }
  recurringWindows {
    id
    weekday
    start
    end
  }
  oneOffWindows {
    id
    date
    start
    end
  }
}`) as unknown as TypedDocumentString<SaveOneOffWindowMutation, SaveOneOffWindowMutationVariables>;
export const DeleteOneOffWindowDocument = new TypedDocumentString(`
    mutation DeleteOneOffWindow($id: ID!) {
  deleteOneOffWindow(id: $id) {
    ...AvailabilityFields
  }
}
    fragment AvailabilityFields on Availability {
  clubs {
    id
    name
    city
    address
  }
  recurringWindows {
    id
    weekday
    start
    end
  }
  oneOffWindows {
    id
    date
    start
    end
  }
}`) as unknown as TypedDocumentString<DeleteOneOffWindowMutation, DeleteOneOffWindowMutationVariables>;
export const SetMyClubsDocument = new TypedDocumentString(`
    mutation SetMyClubs($clubIds: [ID!]!) {
  setMyClubs(clubIds: $clubIds) {
    ...AvailabilityFields
  }
}
    fragment AvailabilityFields on Availability {
  clubs {
    id
    name
    city
    address
  }
  recurringWindows {
    id
    weekday
    start
    end
  }
  oneOffWindows {
    id
    date
    start
    end
  }
}`) as unknown as TypedDocumentString<SetMyClubsMutation, SetMyClubsMutationVariables>;
export const ClubsDocument = new TypedDocumentString(`
    query Clubs {
  clubs {
    id
    name
    city
    address
  }
}
    `) as unknown as TypedDocumentString<ClubsQuery, ClubsQueryVariables>;
export const SendInvitationDocument = new TypedDocumentString(`
    mutation SendInvitation($input: SendInvitationInput!) {
  sendInvitation(input: $input) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<SendInvitationMutation, SendInvitationMutationVariables>;
export const InvitationsDocument = new TypedDocumentString(`
    query Invitations($box: InvitationBox, $status: [InvitationStatus!], $from: Date, $to: Date) {
  invitations(box: $box, status: $status, from: $from, to: $to) {
    ...InvitationCard
  }
}
    fragment InvitationCard on Invitation {
  id
  status
  reason
  cancellationMessage
  slotStart
  slotEnd
  isNew
  club {
    id
    name
  }
  inviter {
    id
    displayName
    photo {
      thumbnailUrl
    }
    level
  }
  invitee {
    id
    displayName
    photo {
      thumbnailUrl
    }
    level
  }
  myRating {
    id
    kind
    status
  }
}`) as unknown as TypedDocumentString<InvitationsQuery, InvitationsQueryVariables>;
export const AcceptInvitationDocument = new TypedDocumentString(`
    mutation AcceptInvitation($id: ID!) {
  acceptInvitation(id: $id) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<AcceptInvitationMutation, AcceptInvitationMutationVariables>;
export const DeclineInvitationDocument = new TypedDocumentString(`
    mutation DeclineInvitation($id: ID!) {
  declineInvitation(id: $id) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<DeclineInvitationMutation, DeclineInvitationMutationVariables>;
export const MarkInvitationsSeenDocument = new TypedDocumentString(`
    mutation MarkInvitationsSeen($ids: [ID!]!) {
  markInvitationsSeen(ids: $ids)
}
    `) as unknown as TypedDocumentString<MarkInvitationsSeenMutation, MarkInvitationsSeenMutationVariables>;
export const CancelInvitationDocument = new TypedDocumentString(`
    mutation CancelInvitation($id: ID!, $message: String) {
  cancelInvitation(id: $id, message: $message) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<CancelInvitationMutation, CancelInvitationMutationVariables>;
export const CompleteTeamDocument = new TypedDocumentString(`
    mutation CompleteTeam($acceptedInvitationId: ID!) {
  completeTeam(acceptedInvitationId: $acceptedInvitationId) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<CompleteTeamMutation, CompleteTeamMutationVariables>;
export const MeDocument = new TypedDocumentString(`
    query Me {
  me {
    id
    onboardingCompleted
    hasNewInvitations
    hasScheduleUpdates
    hasUnreadMessages
    hasUnreadNotifications
    hasFriendRequests
    locale
    role
    isDemo
    adminAlerts {
      openReports
      pendingClubSuggestions
      pendingPhotos
      descriptionsToReview
    }
    profile {
      id
      displayName
      photo {
        thumbnailUrl
      }
    }
  }
}
    `) as unknown as TypedDocumentString<MeQuery, MeQueryVariables>;
export const SetLocaleDocument = new TypedDocumentString(`
    mutation SetLocale($locale: Locale!) {
  setLocale(locale: $locale) {
    id
    locale
  }
}
    `) as unknown as TypedDocumentString<SetLocaleMutation, SetLocaleMutationVariables>;
export const ConversationsDocument = new TypedDocumentString(`
    query Conversations {
  conversations {
    id
    lastActivityAt
    hasUnread
    otherPlayer {
      id
      displayName
      photo {
        thumbnailUrl
      }
      isDeleted
      isUnavailable
    }
    lastMessage {
      ...ConversationMessage
    }
  }
}
    fragment ConversationMessage on Message {
  id
  body
  createdAt
  author {
    id
  }
}`) as unknown as TypedDocumentString<ConversationsQuery, ConversationsQueryVariables>;
export const ConversationDocument = new TypedDocumentString(`
    query Conversation($playerId: ID!, $before: String) {
  conversation(playerId: $playerId) {
    id
    canWrite
    isWaitingForReply
    otherPlayer {
      id
      displayName
      photo {
        thumbnailUrl
      }
      isDeleted
      isUnavailable
      isBlockedByMe
    }
    entries(before: $before) {
      olderCursor
      newestCursor
      entries {
        __typename
        ...ConversationMessage
        ...ConversationInvitation
      }
    }
  }
}
    fragment ConversationMessage on Message {
  id
  body
  createdAt
  author {
    id
  }
}
fragment ConversationInvitation on Invitation {
  id
  status
  reason
  createdAt
  slotStart
  slotEnd
  inviter {
    id
    displayName
  }
  club {
    id
    name
  }
}`) as unknown as TypedDocumentString<ConversationQuery, ConversationQueryVariables>;
export const ConversationEntriesAfterDocument = new TypedDocumentString(`
    query ConversationEntriesAfter($playerId: ID!, $after: String!) {
  conversation(playerId: $playerId) {
    entriesAfter(after: $after) {
      __typename
      ...ConversationMessage
      ...ConversationInvitation
    }
  }
}
    fragment ConversationMessage on Message {
  id
  body
  createdAt
  author {
    id
  }
}
fragment ConversationInvitation on Invitation {
  id
  status
  reason
  createdAt
  slotStart
  slotEnd
  inviter {
    id
    displayName
  }
  club {
    id
    name
  }
}`) as unknown as TypedDocumentString<ConversationEntriesAfterQuery, ConversationEntriesAfterQueryVariables>;
export const SendMessageDocument = new TypedDocumentString(`
    mutation SendMessage($playerId: ID!, $body: String!) {
  sendMessage(playerId: $playerId, body: $body) {
    id
  }
}
    `) as unknown as TypedDocumentString<SendMessageMutation, SendMessageMutationVariables>;
export const MarkConversationReadDocument = new TypedDocumentString(`
    mutation MarkConversationRead($playerId: ID!) {
  markConversationRead(playerId: $playerId)
}
    `) as unknown as TypedDocumentString<MarkConversationReadMutation, MarkConversationReadMutationVariables>;
export const NotificationsDocument = new TypedDocumentString(`
    query Notifications {
  notifications {
    id
    event
    isRead
    createdAt
    reportedAt
    player {
      id
      displayName
    }
    invitation {
      id
      slotStart
      slotEnd
      club {
        id
        name
      }
    }
  }
}
    `) as unknown as TypedDocumentString<NotificationsQuery, NotificationsQueryVariables>;
export const MarkNotificationsReadDocument = new TypedDocumentString(`
    mutation MarkNotificationsRead($ids: [ID!]) {
  markNotificationsRead(ids: $ids)
}
    `) as unknown as TypedDocumentString<MarkNotificationsReadMutation, MarkNotificationsReadMutationVariables>;
export const NotificationSettingsDocument = new TypedDocumentString(`
    query NotificationSettings {
  me {
    id
    notificationSettings {
      type
      enabled
    }
  }
}
    `) as unknown as TypedDocumentString<NotificationSettingsQuery, NotificationSettingsQueryVariables>;
export const SetNotificationEnabledDocument = new TypedDocumentString(`
    mutation SetNotificationEnabled($type: NotificationType!, $enabled: Boolean!) {
  setNotificationEnabled(type: $type, enabled: $enabled) {
    type
    enabled
  }
}
    `) as unknown as TypedDocumentString<SetNotificationEnabledMutation, SetNotificationEnabledMutationVariables>;
export const CompleteOnboardingDocument = new TypedDocumentString(`
    mutation CompleteOnboarding($input: CompleteOnboardingInput!) {
  completeOnboarding(input: $input) {
    id
    onboardingCompleted
  }
}
    `) as unknown as TypedDocumentString<CompleteOnboardingMutation, CompleteOnboardingMutationVariables>;
export const PlayerDocument = new TypedDocumentString(`
    query Player($id: ID!) {
  player(id: $id) {
    id
    displayName
    photo {
      url
      thumbnailUrl
    }
    level
    preferredSide
    playingSince
    activities
    bio
    relationship
    followedByMe
    canMessage
    isBlockedByMe
    ...PlayerStats
    clubs {
      id
      name
    }
    recurringWindows {
      weekday
      start
      end
    }
  }
}
    fragment PlayerStats on Player {
  level
  attendance {
    attended
    rated
  }
  levelAssessment {
    correct
    shouldBeHigher
    shouldBeLower
    rated
  }
}`) as unknown as TypedDocumentString<PlayerQuery, PlayerQueryVariables>;
export const MyProfileDocument = new TypedDocumentString(`
    query MyProfile {
  me {
    id
    profile {
      id
      displayName
      preferredSide
      level
      playingSince
      activities
      bio
      clubs {
        id
        name
      }
    }
    descriptionReview {
      status
      text
      rejectedCategory
      rejectionMessage
      canRequestReview
    }
  }
}
    `) as unknown as TypedDocumentString<MyProfileQuery, MyProfileQueryVariables>;
export const RequestDescriptionReviewDocument = new TypedDocumentString(`
    mutation RequestDescriptionReview {
  requestDescriptionReview {
    id
  }
}
    `) as unknown as TypedDocumentString<RequestDescriptionReviewMutation, RequestDescriptionReviewMutationVariables>;
export const RequestPhotoReviewDocument = new TypedDocumentString(`
    mutation RequestPhotoReview {
  requestPhotoReview {
    id
  }
}
    `) as unknown as TypedDocumentString<RequestPhotoReviewMutation, RequestPhotoReviewMutationVariables>;
export const UpdateProfileDocument = new TypedDocumentString(`
    mutation UpdateProfile($input: UpdateProfileInput!) {
  updateProfile(input: $input) {
    id
  }
}
    `) as unknown as TypedDocumentString<UpdateProfileMutation, UpdateProfileMutationVariables>;
export const DeleteAccountDocument = new TypedDocumentString(`
    mutation DeleteAccount($displayName: String!) {
  deleteAccount(displayName: $displayName)
}
    `) as unknown as TypedDocumentString<DeleteAccountMutation, DeleteAccountMutationVariables>;
export const MyPhotoDocument = new TypedDocumentString(`
    query MyPhoto {
  me {
    id
    profile {
      id
      photo {
        url
        thumbnailUrl
      }
    }
    photoReview {
      status
      photo {
        url
        thumbnailUrl
      }
      rejectedCategory
      rejectionMessage
      canRequestReview
    }
  }
}
    `) as unknown as TypedDocumentString<MyPhotoQuery, MyPhotoQueryVariables>;
export const RemoveProfilePhotoDocument = new TypedDocumentString(`
    mutation RemoveProfilePhoto {
  removeProfilePhoto {
    id
  }
}
    `) as unknown as TypedDocumentString<RemoveProfilePhotoMutation, RemoveProfilePhotoMutationVariables>;
export const PendingRatingsDocument = new TypedDocumentString(`
    query PendingRatings {
  pendingRatings {
    id
    kind
    invitation {
      ...InvitationCard
    }
    ratedPlayer {
      id
      displayName
      photo {
        thumbnailUrl
      }
      level
    }
  }
}
    fragment InvitationCard on Invitation {
  id
  status
  reason
  cancellationMessage
  slotStart
  slotEnd
  isNew
  club {
    id
    name
  }
  inviter {
    id
    displayName
    photo {
      thumbnailUrl
    }
    level
  }
  invitee {
    id
    displayName
    photo {
      thumbnailUrl
    }
    level
  }
  myRating {
    id
    kind
    status
  }
}`) as unknown as TypedDocumentString<PendingRatingsQuery, PendingRatingsQueryVariables>;
export const RateInviteeDocument = new TypedDocumentString(`
    mutation RateInvitee($id: ID!, $attended: Boolean!, $levelAssessment: LevelAssessment) {
  rateInvitee(
    attendanceCheckId: $id
    attended: $attended
    levelAssessment: $levelAssessment
  ) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<RateInviteeMutation, RateInviteeMutationVariables>;
export const RateInviterDocument = new TypedDocumentString(`
    mutation RateInviter($id: ID!, $levelAssessment: LevelAssessment!) {
  rateInviter(attendanceCheckId: $id, levelAssessment: $levelAssessment) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<RateInviterMutation, RateInviterMutationVariables>;
export const AbsencesDocument = new TypedDocumentString(`
    query Absences {
  absences {
    id
    disputeUntil
    dispute
    nextDisputeAt
    invitation {
      ...InvitationCard
    }
  }
}
    fragment InvitationCard on Invitation {
  id
  status
  reason
  cancellationMessage
  slotStart
  slotEnd
  isNew
  club {
    id
    name
  }
  inviter {
    id
    displayName
    photo {
      thumbnailUrl
    }
    level
  }
  invitee {
    id
    displayName
    photo {
      thumbnailUrl
    }
    level
  }
  myRating {
    id
    kind
    status
  }
}`) as unknown as TypedDocumentString<AbsencesQuery, AbsencesQueryVariables>;
export const DisputeNoShowDocument = new TypedDocumentString(`
    mutation DisputeNoShow($id: ID!, $body: String!, $includeConversation: Boolean!) {
  disputeNoShow(
    attendanceCheckId: $id
    body: $body
    includeConversation: $includeConversation
  )
}
    `) as unknown as TypedDocumentString<DisputeNoShowMutation, DisputeNoShowMutationVariables>;
export const CloseAbsenceDocument = new TypedDocumentString(`
    mutation CloseAbsence($id: ID!) {
  closeAbsence(attendanceCheckId: $id)
}
    `) as unknown as TypedDocumentString<CloseAbsenceMutation, CloseAbsenceMutationVariables>;
export const ReferralLinkDocument = new TypedDocumentString(`
    query ReferralLink {
  me {
    id
    referralLink {
      id
      url
    }
  }
}
    `) as unknown as TypedDocumentString<ReferralLinkQuery, ReferralLinkQueryVariables>;
export const ReferralPreviewDocument = new TypedDocumentString(`
    query ReferralPreview($token: String!, $isSignedIn: Boolean!) {
  referral(token: $token) {
    valid
    creator {
      id
      displayName
      photo {
        thumbnailUrl
      }
      level
      preferredSide
      relationship @include(if: $isSignedIn)
    }
  }
}
    `) as unknown as TypedDocumentString<ReferralPreviewQuery, ReferralPreviewQueryVariables>;
export const RegenerateReferralLinkDocument = new TypedDocumentString(`
    mutation RegenerateReferralLink {
  regenerateReferralLink {
    id
    url
  }
}
    `) as unknown as TypedDocumentString<RegenerateReferralLinkMutation, RegenerateReferralLinkMutationVariables>;
export const AcceptReferralAsFriendDocument = new TypedDocumentString(`
    mutation AcceptReferralAsFriend($token: String!) {
  acceptReferralAsFriend(token: $token)
}
    `) as unknown as TypedDocumentString<AcceptReferralAsFriendMutation, AcceptReferralAsFriendMutationVariables>;
export const RelationshipsDocument = new TypedDocumentString(`
    query Relationships {
  me {
    id
    friendRequests {
      incoming {
        id
        sender {
          ...RelatedPlayer
        }
      }
      outgoing {
        id
        receiver {
          ...RelatedPlayer
        }
      }
    }
    friends {
      ...RelatedPlayer
    }
    following {
      ...RelatedPlayer
    }
    followers {
      ...RelatedPlayer
    }
  }
}
    fragment RelatedPlayer on Player {
  id
  displayName
  photo {
    thumbnailUrl
  }
  level
  preferredSide
}`) as unknown as TypedDocumentString<RelationshipsQuery, RelationshipsQueryVariables>;
export const SendFriendRequestDocument = new TypedDocumentString(`
    mutation SendFriendRequest($playerId: ID!) {
  sendFriendRequest(playerId: $playerId) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<SendFriendRequestMutation, SendFriendRequestMutationVariables>;
export const RespondToFriendRequestDocument = new TypedDocumentString(`
    mutation RespondToFriendRequest($id: ID!, $accept: Boolean!) {
  respondToFriendRequest(id: $id, accept: $accept) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<RespondToFriendRequestMutation, RespondToFriendRequestMutationVariables>;
export const CancelFriendRequestDocument = new TypedDocumentString(`
    mutation CancelFriendRequest($id: ID!) {
  cancelFriendRequest(id: $id) {
    id
    status
  }
}
    `) as unknown as TypedDocumentString<CancelFriendRequestMutation, CancelFriendRequestMutationVariables>;
export const RemoveFriendDocument = new TypedDocumentString(`
    mutation RemoveFriend($playerId: ID!) {
  removeFriend(playerId: $playerId)
}
    `) as unknown as TypedDocumentString<RemoveFriendMutation, RemoveFriendMutationVariables>;
export const FollowDocument = new TypedDocumentString(`
    mutation Follow($playerId: ID!) {
  follow(playerId: $playerId) {
    id
    followedByMe
  }
}
    `) as unknown as TypedDocumentString<FollowMutation, FollowMutationVariables>;
export const UnfollowDocument = new TypedDocumentString(`
    mutation Unfollow($playerId: ID!) {
  unfollow(playerId: $playerId) {
    id
    followedByMe
  }
}
    `) as unknown as TypedDocumentString<UnfollowMutation, UnfollowMutationVariables>;
export const BlockPlayerDocument = new TypedDocumentString(`
    mutation BlockPlayer($playerId: ID!) {
  block(playerId: $playerId) {
    id
    isBlockedByMe
  }
}
    `) as unknown as TypedDocumentString<BlockPlayerMutation, BlockPlayerMutationVariables>;
export const UnblockPlayerDocument = new TypedDocumentString(`
    mutation UnblockPlayer($playerId: ID!) {
  unblock(playerId: $playerId) {
    id
    isBlockedByMe
  }
}
    `) as unknown as TypedDocumentString<UnblockPlayerMutation, UnblockPlayerMutationVariables>;
export const ReportPlayerDocument = new TypedDocumentString(`
    mutation ReportPlayer($input: ReportPlayerInput!) {
  reportPlayer(input: $input)
}
    `) as unknown as TypedDocumentString<ReportPlayerMutation, ReportPlayerMutationVariables>;
export const AvailablePlayersDocument = new TypedDocumentString(`
    query AvailablePlayers($input: AvailablePlayersInput!) {
  availablePlayers(input: $input) {
    player {
      id
      displayName
      photo {
        thumbnailUrl
      }
      level
      preferredSide
      activities
      relationship
      followedByMe
      ...PlayerStats
    }
    free {
      start
      end
    }
    hasPendingInvitation
  }
}
    fragment PlayerStats on Player {
  level
  attendance {
    attended
    rated
  }
  levelAssessment {
    correct
    shouldBeHigher
    shouldBeLower
    rated
  }
}`) as unknown as TypedDocumentString<AvailablePlayersQuery, AvailablePlayersQueryVariables>;
export const ClubPlayersDocument = new TypedDocumentString(`
    query ClubPlayers($input: ClubPlayersInput!) {
  clubPlayers(input: $input) {
    player {
      id
      displayName
      photo {
        thumbnailUrl
      }
      level
      preferredSide
      activities
      relationship
      followedByMe
      ...PlayerStats
      clubs {
        id
        name
      }
    }
    recurringWindows {
      weekday
      start
      end
    }
  }
}
    fragment PlayerStats on Player {
  level
  attendance {
    attended
    rated
  }
  levelAssessment {
    correct
    shouldBeHigher
    shouldBeLower
    rated
  }
}`) as unknown as TypedDocumentString<ClubPlayersQuery, ClubPlayersQueryVariables>;
export const FreeTogetherDocument = new TypedDocumentString(`
    query FreeTogether($from: Date!, $to: Date!) {
  freeTogether(from: $from, to: $to) {
    date
    start
    end
    players
  }
}
    `) as unknown as TypedDocumentString<FreeTogetherQuery, FreeTogetherQueryVariables>;