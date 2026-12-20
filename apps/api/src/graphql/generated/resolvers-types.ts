import type { GraphQLResolveInfo, GraphQLScalarType, GraphQLScalarTypeConfig } from 'graphql';
import type { Player as PlayerModel, Club as ClubModel, RecurringWindow as RecurringWindowModel, OneOffWindow as OneOffWindowModel, Invitation as InvitationModel, Message as MessageModel, AttendanceCheck as AttendanceCheckModel, FriendRequest as FriendRequestModel, Referral as ReferralModel, ClubSuggestion as ClubSuggestionModel, Report as ReportModel, Notification as NotificationModel, AdminAction as AdminActionModel, DemoEvent as DemoEventModel, ProfilePhoto as ProfilePhotoModel, ProfileDescription as ProfileDescriptionModel } from '../../generated/prisma/client.js';
import type { ConversationView as ConversationViewModel } from '../../conversations/service.js';
import type { AbsenceView as AbsenceViewModel } from '../../ratings/disputes.js';
import type { ReportMessageView as ReportMessageViewModel } from '../../admin/reports.js';
import type { AdminView as AdminViewModel } from '../../admin/players.js';
import type { AdminPhotoView as AdminPhotoViewModel } from '../../photos/service.js';
import type { AdminDescriptionView as AdminDescriptionViewModel } from '../../moderation/descriptions.js';
import type { GraphQLContext } from '../context.js';
export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Omit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>;
export type RequireFields<T, K extends keyof T> = Omit<T, K> & { [P in K]-?: NonNullable<T[P]> };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  Date: { input: string; output: string; }
  DateTime: { input: Date; output: Date; }
  LocalTime: { input: number; output: number; }
};

/**
 * A no-show marked on the viewer, newer than 7 days and not closed (GAME-13, D-032, D-092). The
 * viewer learns only that they were marked absent, never the rest of the rating (D-031).
 */
export type Absence = {
  __typename?: 'Absence';
  dispute: NoShowDisputeAvailability;
  /** The last moment a dispute can be sent. */
  disputeUntil: Scalars['DateTime']['output'];
  /** The rating's id. */
  id: Scalars['ID']['output'];
  invitation: Invitation;
  /** With LIMIT_REACHED: when the next dispute can be sent. */
  nextDisputeAt?: Maybe<Scalars['DateTime']['output']>;
};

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

/** An admin and who made them one; null for the first admin, set in the database (D-087). */
export type Admin = {
  __typename?: 'Admin';
  grantedAt?: Maybe<Scalars['DateTime']['output']>;
  grantedBy?: Maybe<AdminPlayer>;
  player: AdminPlayer;
};

/** An audit log entry (D-087). */
export type AdminAction = {
  __typename?: 'AdminAction';
  action: AdminActionType;
  admin: AdminPlayer;
  /** Changed club fields: name, city, address (CLUB_UPDATED). */
  changedFields: Array<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  /** The admin note (REPORT_CONFIRMED, REPORT_REJECTED, PLAYER_SUSPENDED from a report). */
  note?: Maybe<Scalars['String']['output']>;
  /** The suspension reason (PLAYER_SUSPENDED). */
  reason?: Maybe<ReportCategory>;
  targetClub?: Maybe<AdminClub>;
  targetPlayer?: Maybe<AdminPlayer>;
  targetReport?: Maybe<Report>;
};

export type AdminActionPage = {
  __typename?: 'AdminActionPage';
  items: Array<AdminAction>;
  total: Scalars['Int']['output'];
};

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

export type AdminAlerts = {
  __typename?: 'AdminAlerts';
  /** Descriptions waiting for the admin (ADM-09, D-105). */
  descriptionsToReview: Scalars['Int']['output'];
  openReports: Scalars['Int']['output'];
  pendingClubSuggestions: Scalars['Int']['output'];
  /** Photos waiting for the admin (ADM-09, D-108). */
  pendingPhotos: Scalars['Int']['output'];
};

export type AdminClub = {
  __typename?: 'AdminClub';
  active: Scalars['Boolean']['output'];
  address?: Maybe<Scalars['String']['output']>;
  city: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  playerCount: Scalars['Int']['output'];
};

export type AdminClubPage = {
  __typename?: 'AdminClubPage';
  items: Array<AdminClub>;
  total: Scalars['Int']['output'];
};

/** A description in the admin's queue or decided by the model (ADM-09, D-105). */
export type AdminDescription = {
  __typename?: 'AdminDescription';
  checkCategories: Array<ContentCategory>;
  /** Null when the model has not answered (an error, or no model configured). */
  checkDecision?: Maybe<ContentCheckDecision>;
  /** The model's reason, seen only by the admin (SR-PRIV-17). */
  checkReason?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  decidedAt?: Maybe<Scalars['DateTime']['output']>;
  id: Scalars['ID']['output'];
  player: AdminPlayer;
  /** The owner asked a person to check the model's rejection (PRO-04). */
  reviewRequestedAt?: Maybe<Scalars['DateTime']['output']>;
  status: ContentStatus;
  text: Scalars['String']['output'];
};

export type AdminDescriptionPage = {
  __typename?: 'AdminDescriptionPage';
  items: Array<AdminDescription>;
  total: Scalars['Int']['output'];
};

/** A photo waiting for the admin (ADM-09). */
export type AdminPhoto = {
  __typename?: 'AdminPhoto';
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  photo: Photo;
  player: AdminPlayer;
};

export type AdminPhotoPage = {
  __typename?: 'AdminPhotoPage';
  items: Array<AdminPhoto>;
  total: Scalars['Int']['output'];
};

/** Admin view of an account (D-087). */
export type AdminPlayer = {
  __typename?: 'AdminPlayer';
  /** An admin turned off this player's no-show disputes (D-092). */
  areNoShowDisputesBlocked: Scalars['Boolean']['output'];
  attendance: AttendanceSummary;
  clubs: Array<Club>;
  createdAt: Scalars['DateTime']['output'];
  displayName: Scalars['String']['output'];
  /** Null once the account is deleted. */
  email?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  /** Every no-show dispute this player sent, newest first. */
  noShowDisputes: Array<Report>;
  /** No-show disputes this player sent in the last 30 days. */
  recentNoShowDisputes: Scalars['Int']['output'];
  /** Reports against this player, newest first. */
  reportsAgainst: Array<Report>;
  role: Role;
  status: AccountStatus;
  suspendedAt?: Maybe<Scalars['DateTime']['output']>;
  /** How many times the account was suspended, from the audit log. */
  suspensionCount: Scalars['Int']['output'];
  suspensionDetails?: Maybe<Scalars['String']['output']>;
  suspensionReason?: Maybe<ReportCategory>;
};

export type AdminPlayerPage = {
  __typename?: 'AdminPlayerPage';
  items: Array<AdminPlayer>;
  total: Scalars['Int']['output'];
};

/** A rating the viewer gives. Only the rater ever sees an individual rating (D-031). */
export type AttendanceCheck = {
  __typename?: 'AttendanceCheck';
  attended?: Maybe<Scalars['Boolean']['output']>;
  id: Scalars['ID']['output'];
  invitation: Invitation;
  kind: AttendanceCheckKind;
  levelAssessment?: Maybe<LevelAssessment>;
  /** The player being rated. */
  ratedPlayer: Player;
  requestedAt: Scalars['DateTime']['output'];
  status: AttendanceCheckStatus;
  submittedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type AttendanceCheckKind =
  | 'INVITEE_RATES_INVITER'
  | 'INVITER_RATES_INVITEE';

export type AttendanceCheckStatus =
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REQUESTED'
  | 'SUBMITTED'
  | 'VOIDED';

/** Shown as bars and ticks, e.g. 14/14 (D-017). */
export type AttendanceSummary = {
  __typename?: 'AttendanceSummary';
  attended: Scalars['Int']['output'];
  rated: Scalars['Int']['output'];
};

/** Clubs and time windows. Windows apply to all of the player's clubs (D-036). */
export type Availability = {
  __typename?: 'Availability';
  clubs: Array<Club>;
  /** Today and later, by date and start (D-068). */
  oneOffWindows: Array<OneOffWindow>;
  /** Paused until this date, inclusive (D-026). Null when not paused. */
  pausedUntil?: Maybe<Scalars['Date']['output']>;
  /** By weekday and start. */
  recurringWindows: Array<RecurringWindow>;
};

/** A player free for the searched slot (GAME-01). */
export type AvailablePlayer = {
  __typename?: 'AvailablePlayer';
  /**
   * The player's free time that day: the one interval containing the slot, or every interval when
   * searching the whole day; nothing else of their schedule (SR-PRIV-07).
   */
  free: Array<FreeTime>;
  /** The viewer has a pending invitation to this player for an overlapping slot (that day for a whole-day search). */
  hasPendingInvitation: Scalars['Boolean']['output'];
  player: Player;
};

export type AvailablePlayersInput = {
  /** Only the viewer's own clubs. */
  clubIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  date: Scalars['Date']['input'];
  end?: InputMaybe<Scalars['LocalTime']['input']>;
  start?: InputMaybe<Scalars['LocalTime']['input']>;
};

export type Club = {
  __typename?: 'Club';
  address?: Maybe<Scalars['String']['output']>;
  city: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
};

export type ClubInput = {
  address?: InputMaybe<Scalars['String']['input']>;
  city: Scalars['String']['input'];
  name: Scalars['String']['input'];
};

export type ClubPlayer = {
  __typename?: 'ClubPlayer';
  player: Player;
  /** Recurring windows only, by weekday and start; never one-off windows (SR-PRIV-08). */
  recurringWindows: Array<WeeklyTime>;
};

/**
 * The slot follows the one-off window rules (D-068). Without start and end: the whole day. Without
 * clubIds: all of the viewer's clubs.
 */
export type ClubPlayersInput = {
  /** Only the viewer's own clubs. */
  clubIds?: InputMaybe<Array<Scalars['ID']['input']>>;
};

export type ClubSortField =
  | 'CITY'
  | 'NAME'
  | 'PLAYERS'
  | 'STATUS';

export type ClubSuggestion = {
  __typename?: 'ClubSuggestion';
  city: Scalars['String']['output'];
  club?: Maybe<Club>;
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  resolvedAt?: Maybe<Scalars['DateTime']['output']>;
  status: ClubSuggestionStatus;
  submittedBy: Player;
};

export type ClubSuggestionStatus =
  | 'ACCEPTED'
  | 'PENDING'
  | 'REJECTED';

export type CompleteOnboardingInput = {
  activities?: Array<Activity>;
  /** Trimmed; empty means none (D-102). */
  bio?: InputMaybe<Scalars['String']['input']>;
  clubIds: Array<Scalars['ID']['input']>;
  displayName: Scalars['String']['input'];
  level: PlayerLevel;
  /** First day of a month, not in the future. */
  playingSince: Scalars['Date']['input'];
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

/** Profile content waits for the model (`PENDING`) or the admin (`IN_REVIEW`); other players see only an approved one (D-105, D-108). */
export type ContentStatus =
  | 'APPROVED'
  | 'IN_REVIEW'
  | 'PENDING'
  | 'REJECTED';

/**
 * The viewer's conversation with another player (D-074, D-081). Before the first message it exists
 * only in the API: `id` and `lastActivityAt` are null, and invitations between the two already show.
 */
export type Conversation = {
  __typename?: 'Conversation';
  /** False after a block either way and when the other account is deleted or suspended. */
  canWrite: Scalars['Boolean']['output'];
  /** Messages and invitations of the pair, newest page first; `before` is a cursor from the previous page. */
  entries: ConversationEntryPage;
  /** Entries newer than the cursor, oldest first; for refreshing an open conversation. */
  entriesAfter: Array<ConversationEntry>;
  /** A message from the other player is newer than the viewer's last read. */
  hasUnread: Scalars['Boolean']['output'];
  id?: Maybe<Scalars['ID']['output']>;
  /** Ten messages wait for the first reply and the two are not friends and have no accepted game (WAITING_FOR_REPLY). */
  isWaitingForReply: Scalars['Boolean']['output'];
  lastActivityAt?: Maybe<Scalars['DateTime']['output']>;
  lastMessage?: Maybe<Message>;
  otherPlayer: Player;
};


/**
 * The viewer's conversation with another player (D-074, D-081). Before the first message it exists
 * only in the API: `id` and `lastActivityAt` are null, and invitations between the two already show.
 */
export type ConversationEntriesArgs = {
  before?: InputMaybe<Scalars['String']['input']>;
  first?: InputMaybe<Scalars['Int']['input']>;
};


/**
 * The viewer's conversation with another player (D-074, D-081). Before the first message it exists
 * only in the API: `id` and `lastActivityAt` are null, and invitations between the two already show.
 */
export type ConversationEntriesAfterArgs = {
  after: Scalars['String']['input'];
};

/** A message, or an invitation between the two shown as an entry with its status (D-081). */
export type ConversationEntry = Invitation | Message;

export type ConversationEntryPage = {
  __typename?: 'ConversationEntryPage';
  /** Oldest first. */
  entries: Array<ConversationEntry>;
  /** Cursor of the newest entry, for `entriesAfter`. */
  newestCursor?: Maybe<Scalars['String']['output']>;
  /** Cursor of the oldest entry, to load older ones; null when there are none. */
  olderCursor?: Maybe<Scalars['String']['output']>;
};

export type DemoEvent = {
  __typename?: 'DemoEvent';
  createdAt: Scalars['DateTime']['output'];
  /** `extensions.code` of the error if the mutation failed; not always an ErrorCode value. */
  errorCode?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  kind: DemoEventKind;
  /** The mutation's root field (MUTATION only). */
  operation?: Maybe<Scalars['String']['output']>;
};

/** Demo account activity (D-112). */
export type DemoEventKind =
  | 'MUTATION'
  | 'SIGN_IN';

/** One sign-in into the demo account and what was done in that session (ADM-10, D-112). */
export type DemoVisit = {
  __typename?: 'DemoVisit';
  /** Mutations, the rejected ones included. */
  actionCount: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  lastEventAt: Scalars['DateTime']['output'];
  /** Mutations that failed with an error. */
  rejectedCount: Scalars['Int']['output'];
  startedAt: Scalars['DateTime']['output'];
};

export type DemoVisitPage = {
  __typename?: 'DemoVisitPage';
  items: Array<DemoVisit>;
  total: Scalars['Int']['output'];
};

/** ADM-09: the admin's queue, or the model's decisions of the last 30 days (D-105). */
export type DescriptionFilter =
  | 'APPROVED_BY_MODEL'
  | 'REJECTED_BY_MODEL'
  | 'TO_REVIEW';

/** The viewer's newest „Opis” that is not approved yet; others still see `Player.bio` (D-105). */
export type DescriptionReview = {
  __typename?: 'DescriptionReview';
  /** A rejection by the model that the viewer has not asked a person to check yet (PRO-04). */
  canRequestReview: Scalars['Boolean']['output'];
  /** Set when rejected; the web app shows a fixed message for it. */
  rejectedCategory?: Maybe<ContentCategory>;
  status: ContentStatus;
  text: Scalars['String']['output'];
};

export type DevicePlatform =
  | 'ANDROID'
  | 'IOS';

/** Values of `extensions.code` on business-rule errors. */
export type ErrorCode =
  /** The player already has the admin role (ADM-06). */
  | 'ALREADY_ADMIN'
  /**
   * The viewer blocks this player (D-020). A blocked player gets NOT_FOUND instead, so the block
   * is not revealed (D-046).
   */
  | 'BLOCKED'
  /** A club with this name already exists in this city (ADM-01). */
  | 'DUPLICATE_CLUB'
  /** The inviter already has a pending invitation to this player for an overlapping slot. */
  | 'DUPLICATE_INVITATION'
  | 'FORBIDDEN'
  /** The invitation is no longer in a state that allows this action. */
  | 'INVALID_STATE'
  | 'NOT_FOUND'
  /** Team complete needs an accepted invitation for the same club and slot (D-040). */
  | 'NO_ACCEPTED_INVITATION'
  | 'ONBOARDING_REQUIRED'
  /** Too many actions in a short time, e.g. more than 30 invitations in an hour (SR-API-04). */
  | 'RATE_LIMITED'
  /** The invite link is used, revoked or expired (D-014). */
  | 'REFERRAL_INVALID'
  /** The invitee declined this inviter for an overlapping slot (D-034). */
  | 'REINVITE_NOT_ALLOWED'
  /** The slot has already started. */
  | 'SLOT_IN_PAST'
  /** The invitee already has an accepted invitation for an overlapping slot (D-027). */
  | 'SLOT_TAKEN'
  /** The inviter already has 3 pending invitations to this player (D-076). */
  | 'TOO_MANY_PENDING_INVITATIONS'
  /** Too many requests from one player or address in a short time, whatever they are (SR-API-03, SR-API-04). */
  | 'TOO_MANY_REQUESTS'
  | 'UNAUTHENTICATED'
  | 'VALIDATION_FAILED'
  /** Ten messages wait for the first reply (D-081). */
  | 'WAITING_FOR_REPLY';

export type FreeTime = {
  __typename?: 'FreeTime';
  end: Scalars['LocalTime']['output'];
  start: Scalars['LocalTime']['output'];
};

/**
 * A stretch of the viewer's free time on one day, after their arranged games, and how many players
 * they can see in the searches are free for at least an hour of it; a count only (D-085, SR-PRIV-12).
 */
export type FreeTogether = {
  __typename?: 'FreeTogether';
  date: Scalars['Date']['output'];
  end: Scalars['LocalTime']['output'];
  players: Scalars['Int']['output'];
  start: Scalars['LocalTime']['output'];
};

export type FriendRequest = {
  __typename?: 'FriendRequest';
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  receiver: Player;
  sender: Player;
  status: FriendRequestStatus;
};

export type FriendRequestStatus =
  | 'ACCEPTED'
  | 'CANCELLED'
  | 'DECLINED'
  | 'PENDING';

export type FriendRequests = {
  __typename?: 'FriendRequests';
  incoming: Array<FriendRequest>;
  outgoing: Array<FriendRequest>;
};

export type GameHistoryEntry = {
  __typename?: 'GameHistoryEntry';
  invitation: Invitation;
  /** The other party. */
  player: Player;
};

export type GameHistoryPage = {
  __typename?: 'GameHistoryPage';
  entries: Array<GameHistoryEntry>;
  /** Pass as `after` to get the next page. Null on the last page. */
  nextCursor?: Maybe<Scalars['String']['output']>;
};

export type Invitation = {
  __typename?: 'Invitation';
  /** Only for CANCELLED by a party (BY_INVITER, BY_INVITEE); at most 200 characters (D-079). */
  cancellationMessage?: Maybe<Scalars['String']['output']>;
  club: Club;
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  invitee: Player;
  inviter: Player;
  /** The viewer is the party to notify of the last change and has not seen it yet („Nowe”, D-078, D-079). */
  isNew: Scalars['Boolean']['output'];
  /** The viewer's own rating for this invitation, if one was requested. */
  myRating?: Maybe<AttendanceCheck>;
  /** The invitation that replaced this one (D-035). */
  nextInvitation?: Maybe<Invitation>;
  phase?: Maybe<InvitationPhase>;
  /** The invitation this one replaced (D-035). */
  previousInvitation?: Maybe<Invitation>;
  /** BLOCKED only for the player who blocked; the other party sees BY_INVITER or BY_INVITEE, after whoever blocked (D-046). */
  reason?: Maybe<InvitationReason>;
  slotEnd: Scalars['DateTime']['output'];
  slotStart: Scalars['DateTime']['output'];
  status: InvitationStatus;
};

export type InvitationBox =
  /** Invitations I received. */
  | 'RECEIVED'
  /** Invitations I sent. */
  | 'SENT';

/** Derived from status, slot and the current time; never stored. */
export type InvitationPhase =
  | 'FINISHED'
  | 'IN_PROGRESS'
  | 'UPCOMING';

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

/** Submitted level ratings from both kinds of rating (D-031, D-091). */
export type LevelAssessmentSummary = {
  __typename?: 'LevelAssessmentSummary';
  correct: Scalars['Int']['output'];
  rated: Scalars['Int']['output'];
  shouldBeHigher: Scalars['Int']['output'];
  shouldBeLower: Scalars['Int']['output'];
};

/** Interface and email language (D-104). */
export type Locale =
  | 'EN'
  | 'PL';

/** The signed-in player, including private fields. */
export type Me = {
  __typename?: 'Me';
  /** Admins only, null for players: what waits in the panel (the dot at „Admin”, D-087). */
  adminAlerts?: Maybe<AdminAlerts>;
  availability: Availability;
  /** A description waiting for the check or rejected; null when there is none (PRO-02, D-105). */
  descriptionReview?: Maybe<DescriptionReview>;
  email: Scalars['String']['output'];
  emailVerified: Scalars['Boolean']['output'];
  /** Players who follow the viewer; read-only, a block is the only way to stop it (D-101). */
  followers: Array<Player>;
  following: Array<Player>;
  /** Pending ones, newest first; suspended and deleted players are left out (REL-05, D-101). */
  friendRequests: FriendRequests;
  /** REL-05: by name; suspended and deleted players are left out, as in `following` and `followers`. */
  friends: Array<Player>;
  /** A received pending friend request (the dot at „Znajomi”, D-101). */
  hasFriendRequests: Scalars['Boolean']['output'];
  /** A received pending invitation the viewer has not seen yet (the dot at „Zaproszenia”, D-078). */
  hasNewInvitations: Scalars['Boolean']['output'];
  /** An accepted or cancelled game the viewer has not seen yet, before its slot (the dot at „Terminarz”, D-079). */
  hasScheduleUpdates: Scalars['Boolean']['output'];
  /** A conversation has a message from the other player the viewer has not read (the dot at „Wiadomości”, D-081). */
  hasUnreadMessages: Scalars['Boolean']['output'];
  /** A notification the viewer has not read (the dot at „Powiadomienia”, D-096). */
  hasUnreadNotifications: Scalars['Boolean']['output'];
  id: Scalars['ID']['output'];
  /** The shared demo account (D-106): no account deletion, data back to the start every midnight. */
  isDemo: Scalars['Boolean']['output'];
  /** Null until the app saves the language chosen before signing in (D-104). */
  locale?: Maybe<Locale>;
  /** Every notification type that can be turned off, with its state; all on by default (D-052, D-053). */
  notificationSettings: Array<NotificationSetting>;
  /** Profile basics and at least one club are set (D-024). */
  onboardingCompleted: Scalars['Boolean']['output'];
  /** A photo waiting for the admin or rejected; null when there is none (PRO-05, D-108). */
  photoReview?: Maybe<PhotoReview>;
  profile: Player;
  /** REF-01: the viewer's invite link, created on first read (D-103). */
  referralLink: Referral;
  role: Role;
};

export type Message = {
  __typename?: 'Message';
  author: Player;
  /** Null once the author's account is deleted („Wiadomość usunięta”, D-081). */
  body?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
};

export type Mutation = {
  __typename?: 'Mutation';
  /** GAME-04. Declines the invitee's overlapping pending invitations (D-027). */
  acceptInvitation: Invitation;
  /**
   * REF-03, REF-04. Sends a friend request to the link's creator, as `sendFriendRequest`. False when
   * none was sent: the link is not valid, it is the viewer's own, they are friends or one blocked the other.
   */
  acceptReferralAsFriend: Scalars['Boolean']['output'];
  /** Admin only (ADM-09, D-105): shows the text on the profile; also overturns the model's rejection. */
  approveDescription: Scalars['Boolean']['output'];
  /** Admin only (ADM-09, D-108): the photo replaces the player's approved one. */
  approvePhoto: Scalars['Boolean']['output'];
  /** SEC-01. Removes the relationships and cancels pending and accepted invitations between the two, in one transaction (D-020, D-037, D-086). */
  block: Player;
  /** ADM-04. Turns the player's no-show disputes off or back on (D-092). */
  blockNoShowDisputes: AdminPlayer;
  /** REL-01. Only the sender, while pending. */
  cancelFriendRequest: FriendRequest;
  /** GAME-06. Pending: the inviter; accepted: either party, before the slot starts. Optional message for the other party (D-079). */
  cancelInvitation: Invitation;
  /** GAME-13. Hides the absence from Start; it can no longer be disputed (D-092). */
  closeAbsence: Scalars['Boolean']['output'];
  /** Profile basics and at least one club (PRO-01, D-024). */
  completeOnboarding: Me;
  /** GAME-07. Cancels the inviter's pending invitations for the same club and identical slot as the given accepted invitation (D-040). Returns the cancelled invitations. */
  completeTeam: Array<Invitation>;
  /**
   * ADM-03. Open reports only; the reported player is not told (D-087). On a NO_SHOW_DISPUTE it voids
   * the no-show and brings back the invitee's submitted level rating (D-031, D-092).
   */
  confirmReport: Report;
  /** ADM-01. */
  createClub: AdminClub;
  /** GAME-05. */
  declineInvitation: Invitation;
  /**
   * ACC-06. Anonymises the account, cancels its invitations and signs it out everywhere; `displayName`
   * must be the account's current name (D-019, D-037, D-093).
   */
  deleteAccount: Scalars['Boolean']['output'];
  /** AVL-04. */
  deleteOneOffWindow: Availability;
  /** ADM-05. As `deleteAccount`, confirmed with the player's name; never an admin (D-093). */
  deletePlayer: Scalars['Boolean']['output'];
  /** AVL-03. Deletes a group of recurring windows. */
  deleteRecurringWindows: Availability;
  /**
   * GAME-13. Creates a NO_SHOW_DISPUTE report from the absent invitee against the inviter, with a copy
   * of the pair's conversation when chosen, and closes the absence (D-032, D-092).
   */
  disputeNoShow: Scalars['Boolean']['output'];
  /** REL-04. No consent needed (D-012); INVALID_STATE between friends (D-101). */
  follow: Player;
  /** ADM-06. Never the viewer's own role, never the last admin (D-087). */
  grantAdmin: Admin;
  /** MSG-02. The viewer opened the conversation. */
  markConversationRead: Scalars['Boolean']['output'];
  /** The viewer saw these changes; invitations where the viewer is not the party to notify are ignored (D-078, D-079). */
  markInvitationsSeen: Scalars['Boolean']['output'];
  /** Marks the viewer's notifications as read: the given ones, or all without `ids` (D-096). */
  markNotificationsRead: Scalars['Boolean']['output'];
  /** AVL-05. With declinePending, pending invitations in the period are declined (D-029). */
  pauseAvailability: Availability;
  /** GAME-10. `levelAssessment` is required when `attended` is true and not allowed when false. */
  rateInvitee: AttendanceCheck;
  /** GAME-12. */
  rateInviter: AttendanceCheck;
  /** REF-02. A new invite link; the previous one stops working (D-103). */
  regenerateReferralLink: Referral;
  /** ACC-07. */
  registerPushDevice: Scalars['Boolean']['output'];
  /** Admin only (ADM-09, D-105): hides the text; also overturns the model's approval. */
  rejectDescription: Scalars['Boolean']['output'];
  /** Admin only (ADM-09, D-108): the files are deleted; the player sees the rejection until a new photo. */
  rejectPhoto: Scalars['Boolean']['output'];
  /** ADM-03. On a NO_SHOW_DISPUTE `rejectReport` keeps the rating. */
  rejectReport: Report;
  /** REL-03. */
  removeFriend: Scalars['Boolean']['output'];
  /** PRO-05: removes the viewer's photos, approved and waiting (D-108). */
  removeProfilePhoto: Me;
  /** SEC-02. Stored for the admin; from a conversation with a copy of it (D-086). */
  reportPlayer: Scalars['Boolean']['output'];
  /** PRO-04: once per version, for a rejection by the model (D-105). */
  requestDescriptionReview: Me;
  /** GAME-14. Inviter only; returns the new invitation (D-035). */
  rescheduleInvitation: Invitation;
  /** ADM-02. With `accept`, creates the club from the suggestion (optionally edited). */
  resolveClubSuggestion: ClubSuggestion;
  /** REL-02. Accepting removes following in both directions (D-101). */
  respondToFriendRequest: FriendRequest;
  /** ADM-04. Cancelled invitations stay cancelled. */
  restorePlayer: AdminPlayer;
  resumeAvailability: Availability;
  revokeAdmin: Scalars['Boolean']['output'];
  /** AVL-04. A window on one day, today or later; with replaceWindowId that window is replaced. Overlaps are merged (D-068). */
  saveOneOffWindow: Availability;
  /**
   * AVL-03. The same hours on one or more weekdays; with replaceWindowIds those windows are replaced
   * (editing a group of days). Overlapping or touching windows on a day are merged (D-068).
   */
  saveRecurringWindows: Availability;
  /** REL-01. A pending request from that player is accepted instead; INVALID_STATE between friends (D-101). */
  sendFriendRequest: FriendRequest;
  /** GAME-03. At most 30 sent in an hour and 3 pending to the same player (D-076). */
  sendInvitation: Invitation;
  /** MSG-01, MSG-02. Creates the conversation with the first message (D-081). */
  sendMessage: Message;
  /** ADM-01. Hidden clubs disappear from players' lists and keep their history (D-018). */
  setClubActive: AdminClub;
  /** D-104: the language of the interface and of emails. */
  setLocale: Me;
  /** AVL-01. Replaces the declared clubs: 1–10 active clubs (D-064). */
  setMyClubs: Availability;
  /** ACC-08. Applies to push and the email fallback (D-052). RATING_REQUEST and MARKED_ABSENT fail with VALIDATION_FAILED (D-053). */
  setNotificationEnabled: Array<NotificationSetting>;
  /** AVL-02. */
  suggestClub: ClubSuggestion;
  /** ADM-04. Cancels the player's invitations, signs them out and emails the reason; from a report it confirms the report too (D-034, D-087). */
  suspendPlayer: AdminPlayer;
  /** SEC-01. Removes only the block; relationships and invitations stay as they are (D-086). */
  unblock: Player;
  unblockNoShowDisputes: AdminPlayer;
  unfollow: Player;
  unregisterPushDevice: Scalars['Boolean']['output'];
  updateClub: AdminClub;
  /** PRO-02. */
  updateProfile: Me;
};


export type MutationAcceptInvitationArgs = {
  id: Scalars['ID']['input'];
};


export type MutationAcceptReferralAsFriendArgs = {
  token: Scalars['String']['input'];
};


export type MutationApproveDescriptionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationApprovePhotoArgs = {
  id: Scalars['ID']['input'];
};


export type MutationBlockArgs = {
  playerId: Scalars['ID']['input'];
};


export type MutationBlockNoShowDisputesArgs = {
  playerId: Scalars['ID']['input'];
};


export type MutationCancelFriendRequestArgs = {
  id: Scalars['ID']['input'];
};


export type MutationCancelInvitationArgs = {
  id: Scalars['ID']['input'];
  message?: InputMaybe<Scalars['String']['input']>;
};


export type MutationCloseAbsenceArgs = {
  attendanceCheckId: Scalars['ID']['input'];
};


export type MutationCompleteOnboardingArgs = {
  input: CompleteOnboardingInput;
};


export type MutationCompleteTeamArgs = {
  acceptedInvitationId: Scalars['ID']['input'];
};


export type MutationConfirmReportArgs = {
  id: Scalars['ID']['input'];
  input: ReportDecisionInput;
};


export type MutationCreateClubArgs = {
  input: ClubInput;
};


export type MutationDeclineInvitationArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteAccountArgs = {
  displayName: Scalars['String']['input'];
};


export type MutationDeleteOneOffWindowArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeletePlayerArgs = {
  displayName: Scalars['String']['input'];
  id: Scalars['ID']['input'];
};


export type MutationDeleteRecurringWindowsArgs = {
  ids: Array<Scalars['ID']['input']>;
};


export type MutationDisputeNoShowArgs = {
  attendanceCheckId: Scalars['ID']['input'];
  body: Scalars['String']['input'];
  includeConversation: Scalars['Boolean']['input'];
};


export type MutationFollowArgs = {
  playerId: Scalars['ID']['input'];
};


export type MutationGrantAdminArgs = {
  playerId: Scalars['ID']['input'];
};


export type MutationMarkConversationReadArgs = {
  playerId: Scalars['ID']['input'];
};


export type MutationMarkInvitationsSeenArgs = {
  ids: Array<Scalars['ID']['input']>;
};


export type MutationMarkNotificationsReadArgs = {
  ids?: InputMaybe<Array<Scalars['ID']['input']>>;
};


export type MutationPauseAvailabilityArgs = {
  declinePending?: Scalars['Boolean']['input'];
  until: Scalars['Date']['input'];
};


export type MutationRateInviteeArgs = {
  attendanceCheckId: Scalars['ID']['input'];
  attended: Scalars['Boolean']['input'];
  levelAssessment?: InputMaybe<LevelAssessment>;
};


export type MutationRateInviterArgs = {
  attendanceCheckId: Scalars['ID']['input'];
  levelAssessment: LevelAssessment;
};


export type MutationRegisterPushDeviceArgs = {
  input: RegisterPushDeviceInput;
};


export type MutationRejectDescriptionArgs = {
  category: ContentCategory;
  id: Scalars['ID']['input'];
};


export type MutationRejectPhotoArgs = {
  id: Scalars['ID']['input'];
};


export type MutationRejectReportArgs = {
  id: Scalars['ID']['input'];
  input: ReportDecisionInput;
};


export type MutationRemoveFriendArgs = {
  playerId: Scalars['ID']['input'];
};


export type MutationReportPlayerArgs = {
  input: ReportPlayerInput;
};


export type MutationRescheduleInvitationArgs = {
  id: Scalars['ID']['input'];
  input: RescheduleInvitationInput;
};


export type MutationResolveClubSuggestionArgs = {
  accept: Scalars['Boolean']['input'];
  club?: InputMaybe<ClubInput>;
  id: Scalars['ID']['input'];
};


export type MutationRespondToFriendRequestArgs = {
  accept: Scalars['Boolean']['input'];
  id: Scalars['ID']['input'];
};


export type MutationRestorePlayerArgs = {
  id: Scalars['ID']['input'];
};


export type MutationRevokeAdminArgs = {
  playerId: Scalars['ID']['input'];
};


export type MutationSaveOneOffWindowArgs = {
  input: SaveOneOffWindowInput;
};


export type MutationSaveRecurringWindowsArgs = {
  input: SaveRecurringWindowsInput;
};


export type MutationSendFriendRequestArgs = {
  playerId: Scalars['ID']['input'];
};


export type MutationSendInvitationArgs = {
  input: SendInvitationInput;
};


export type MutationSendMessageArgs = {
  body: Scalars['String']['input'];
  playerId: Scalars['ID']['input'];
};


export type MutationSetClubActiveArgs = {
  active: Scalars['Boolean']['input'];
  id: Scalars['ID']['input'];
};


export type MutationSetLocaleArgs = {
  locale: Locale;
};


export type MutationSetMyClubsArgs = {
  clubIds: Array<Scalars['ID']['input']>;
};


export type MutationSetNotificationEnabledArgs = {
  enabled: Scalars['Boolean']['input'];
  type: NotificationType;
};


export type MutationSuggestClubArgs = {
  input: SuggestClubInput;
};


export type MutationSuspendPlayerArgs = {
  id: Scalars['ID']['input'];
  input: SuspendPlayerInput;
};


export type MutationUnblockArgs = {
  playerId: Scalars['ID']['input'];
};


export type MutationUnblockNoShowDisputesArgs = {
  playerId: Scalars['ID']['input'];
};


export type MutationUnfollowArgs = {
  playerId: Scalars['ID']['input'];
};


export type MutationUnregisterPushDeviceArgs = {
  expoPushToken: Scalars['String']['input'];
};


export type MutationUpdateClubArgs = {
  id: Scalars['ID']['input'];
  input: ClubInput;
};


export type MutationUpdateProfileArgs = {
  input: UpdateProfileInput;
};

/** Whether the viewer can dispute a no-show now (D-092). */
export type NoShowDisputeAvailability =
  | 'AVAILABLE'
  /** An admin turned the player's disputes off. */
  | 'BLOCKED'
  /** Five disputes in the last 30 days; see `nextDisputeAt`. */
  | 'LIMIT_REACHED';

/** One entry of „Powiadomienia” (D-096); kept 30 days. */
export type Notification = {
  __typename?: 'Notification';
  createdAt: Scalars['DateTime']['output'];
  event: NotificationEvent;
  id: Scalars['ID']['output'];
  invitation?: Maybe<Invitation>;
  isRead: Scalars['Boolean']['output'];
  /** The other player, when there is one. */
  player?: Maybe<Player>;
  /** REPORT_RESOLVED: when the viewer sent the report. */
  reportedAt?: Maybe<Scalars['DateTime']['output']>;
};

/** What a notification reports (D-096). NEW_MESSAGE goes out by email only and is never listed. */
export type NotificationEvent =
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
  | 'RATING_REQUEST'
  | 'REPORT_RESOLVED';

export type NotificationSetting = {
  __typename?: 'NotificationSetting';
  enabled: Scalars['Boolean']['output'];
  type: NotificationType;
};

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

export type OneOffWindow = {
  __typename?: 'OneOffWindow';
  date: Scalars['Date']['output'];
  end: Scalars['LocalTime']['output'];
  id: Scalars['ID']['output'];
  start: Scalars['LocalTime']['output'];
};

/**
 * A profile photo, square WebP: `url` is 512 px, `thumbnailUrl` 128 px. The links are signed, stay the
 * same for a UTC day and work until the next day ends (D-108).
 */
export type Photo = {
  __typename?: 'Photo';
  thumbnailUrl: Scalars['String']['output'];
  url: Scalars['String']['output'];
};

/** The viewer's newest photo that is not approved yet (D-108). */
export type PhotoReview = {
  __typename?: 'PhotoReview';
  /** Null once rejected: its files are deleted. */
  photo?: Maybe<Photo>;
  status: ContentStatus;
};

/** Public profile of a player, as other players see it (PRO-03). */
export type Player = {
  __typename?: 'Player';
  /** Empty when the player has not chosen any (D-093). */
  activities: Array<Activity>;
  /** Aggregate only; individual ratings are never exposed (D-031). */
  attendance: AttendanceSummary;
  avatarUrl?: Maybe<Scalars['String']['output']>;
  /** „Opis”: plain text, at most 200 characters; only an approved one, null when there is none (D-102, D-105). */
  bio?: Maybe<Scalars['String']['output']>;
  /** The viewer may write to this player (MSG-01, D-074, D-081, SR-AUTHZ-07). */
  canMessage: Scalars['Boolean']['output'];
  clubs: Array<Club>;
  displayName: Scalars['String']['output'];
  /** Whether the viewer follows this player. */
  followedByMe: Scalars['Boolean']['output'];
  /** Number of past games the viewer played with this player (game history). */
  gamesWithMe: Scalars['Int']['output'];
  id: Scalars['ID']['output'];
  /** The viewer blocked this player; their profile then offers only „Odblokuj” (SEC-01, D-086). */
  isBlockedByMe: Scalars['Boolean']['output'];
  /** The account was deleted; the profile is anonymised (D-019). */
  isDeleted: Scalars['Boolean']['output'];
  /** The account is suspended or deleted; its conversation shows „Konto niedostępne” or „Usunięte konto” (D-086). */
  isUnavailable: Scalars['Boolean']['output'];
  level?: Maybe<PlayerLevel>;
  levelAssessment: LevelAssessmentSummary;
  /** The approved profile photo; null without one (PRO-05, D-108). */
  photo?: Maybe<Photo>;
  /** First day of the month the player started playing (D-065). */
  playingSince?: Maybe<Scalars['Date']['output']>;
  preferredSide?: Maybe<PreferredSide>;
  /**
   * Recurring windows, by weekday and start; empty unless the viewer shares a club with the player,
   * is their friend or follows them, or is the player (D-070, SR-PRIV-09).
   */
  recurringWindows: Array<WeeklyTime>;
  /** Relationship between the viewer and this player. Null when the player is the viewer. */
  relationship?: Maybe<Relationship>;
  /** „Zwykle odwołuje z dużym wyprzedzeniem": at least 3 cancelled accepted invitations in the last 90 days, most of them 12 h or more before the slot (D-049). */
  usuallyCancelsEarly: Scalars['Boolean']['output'];
};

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

export type Query = {
  __typename?: 'Query';
  /** No-shows marked on the viewer that can still be disputed or closed, the earliest first (GAME-13). */
  absences: Array<Absence>;
  /** Admin only (ADM-07), newest first. `search` matches the name or email of the admin or the player, or the name or city of the club. */
  adminActions: AdminActionPage;
  /** Admin only (ADM-01). */
  adminClubs: AdminClubPage;
  /** Admin only (ADM-10): the events of one demo visit, oldest first. */
  adminDemoVisit: Array<DemoEvent>;
  /** Admin only (ADM-10): demo visits of the last 30 days, the latest first (D-112). */
  adminDemoVisits: DemoVisitPage;
  /** Admin only (ADM-09, D-105): the queue oldest first, the model's decisions newest first; demo players are left out. */
  adminDescriptions: AdminDescriptionPage;
  /** Admin only (ADM-09): photos waiting for the admin, oldest first; demo players are left out (D-106). */
  adminPhotos: AdminPhotoPage;
  /** Admin only (ADM-04, ADM-05). `search` matches the name or email. */
  adminPlayers: AdminPlayerPage;
  /** Admin only (ADM-03). */
  adminReport: Report;
  /** Admin only (ADM-03). Without status: every report. `search` matches the name or email of either player; newest first by default. */
  adminReports: ReportPage;
  /** Admin only (ADM-06). */
  admins: Array<Admin>;
  /**
   * Players free for the whole slot (or at any time of the day without hours) at the viewer's clubs,
   * plus free friends and followed players from any club; with clubIds only players of those clubs,
   * friends included (GAME-01, D-001, D-036, D-071). Friends first, then followed players, then the
   * rest, each by name. Level, side and relationship filters are applied by the client.
   */
  availablePlayers: Array<AvailablePlayer>;
  /**
   * Players of the viewer's clubs with their recurring windows, without a time filter (GAME-02).
   * With no clubIds, friends and followed players from any club are added (D-073).
   */
  clubPlayers: Array<ClubPlayer>;
  /** Admin only (ADM-02). */
  clubSuggestions: Array<ClubSuggestion>;
  /** Active clubs, optionally filtered by city (AVL-01). Public. */
  clubs: Array<Club>;
  /** The viewer's conversation with a player, also before the first message (MSG-01, MSG-02). */
  conversation: Conversation;
  /** The viewer's conversations, newest activity first (MSG-03). */
  conversations: Array<Conversation>;
  /** The viewer's free time from `from` to `to` (local days, at most 62) for the timeline on Start (D-085). */
  freeTogether: Array<FreeTogether>;
  /** Past games (GAME-11). */
  gameHistory: GameHistoryPage;
  /** An invitation where the viewer is a party. */
  invitation?: Maybe<Invitation>;
  /**
   * The viewer's invitations, earliest slot first (GAME-04, D-078). Without `box` both directions;
   * `from` and `to` (local days, inclusive) limit the slot's day. A pending invitation whose slot has
   * started is left out.
   */
  invitations: Array<Invitation>;
  me: Me;
  /** The viewer's notifications of the last 30 days, newest first, at most 100 (D-096). */
  notifications: Array<Notification>;
  /** Ratings the viewer still has to give, the earliest finished game first (SYS-03, D-091). */
  pendingRatings: Array<AttendanceCheck>;
  /** A player's public profile (PRO-03). */
  player?: Maybe<Player>;
  /** Preview of an invite link before sign-up or when signed in (REF-03, REF-04). Public. */
  referral: ReferralPreview;
  /** Admin only (ADM-03). The copy of the conversation; every call is written to the audit log (SR-PRIV-14). */
  reportConversation: Array<ReportMessage>;
  /** Today screen (GAME-09). */
  today: Today;
};


export type QueryAdminActionsArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  sortDirection?: InputMaybe<SortDirection>;
};


export type QueryAdminClubsArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  sortBy?: InputMaybe<ClubSortField>;
  sortDirection?: InputMaybe<SortDirection>;
};


export type QueryAdminDemoVisitArgs = {
  id: Scalars['ID']['input'];
};


export type QueryAdminDemoVisitsArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryAdminDescriptionsArgs = {
  filter?: InputMaybe<DescriptionFilter>;
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryAdminPhotosArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryAdminPlayersArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  sortBy?: InputMaybe<PlayerSortField>;
  sortDirection?: InputMaybe<SortDirection>;
  status?: InputMaybe<AccountStatus>;
};


export type QueryAdminReportArgs = {
  id: Scalars['ID']['input'];
};


export type QueryAdminReportsArgs = {
  page?: InputMaybe<Scalars['Int']['input']>;
  pageSize?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  sortBy?: InputMaybe<ReportSortField>;
  sortDirection?: InputMaybe<SortDirection>;
  status?: InputMaybe<ReportStatus>;
};


export type QueryAvailablePlayersArgs = {
  input: AvailablePlayersInput;
};


export type QueryClubPlayersArgs = {
  input: ClubPlayersInput;
};


export type QueryClubSuggestionsArgs = {
  status?: InputMaybe<ClubSuggestionStatus>;
};


export type QueryClubsArgs = {
  city?: InputMaybe<Scalars['String']['input']>;
};


export type QueryConversationArgs = {
  playerId: Scalars['ID']['input'];
};


export type QueryFreeTogetherArgs = {
  from: Scalars['Date']['input'];
  to: Scalars['Date']['input'];
};


export type QueryGameHistoryArgs = {
  after?: InputMaybe<Scalars['String']['input']>;
  first?: InputMaybe<Scalars['Int']['input']>;
};


export type QueryInvitationArgs = {
  id: Scalars['ID']['input'];
};


export type QueryInvitationsArgs = {
  box?: InputMaybe<InvitationBox>;
  from?: InputMaybe<Scalars['Date']['input']>;
  status?: InputMaybe<Array<InvitationStatus>>;
  to?: InputMaybe<Scalars['Date']['input']>;
};


export type QueryPlayerArgs = {
  id: Scalars['ID']['input'];
};


export type QueryReferralArgs = {
  token: Scalars['String']['input'];
};


export type QueryReportConversationArgs = {
  id: Scalars['ID']['input'];
};

export type RecurringWindow = {
  __typename?: 'RecurringWindow';
  end: Scalars['LocalTime']['output'];
  id: Scalars['ID']['output'];
  start: Scalars['LocalTime']['output'];
  /** ISO weekday: 1 = Monday … 7 = Sunday. */
  weekday: Scalars['Int']['output'];
};

export type Referral = {
  __typename?: 'Referral';
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  /** Full link to share, e.g. https://pogramy.app/i/<token>. */
  url: Scalars['String']['output'];
};

/** What opening an invite link shows (REF-03, REF-04). Public. */
export type ReferralPreview = {
  __typename?: 'ReferralPreview';
  /** Only the public profile (SR-PRIV-04); null when not valid. */
  creator?: Maybe<Player>;
  /** False for an unknown or replaced link, or when its creator is no longer active. */
  valid: Scalars['Boolean']['output'];
};

export type RegisterPushDeviceInput = {
  expoPushToken: Scalars['String']['input'];
  platform: DevicePlatform;
};

/** How the viewer relates to another player. */
export type Relationship =
  | 'FRIEND'
  | 'FRIEND_REQUEST_RECEIVED'
  | 'FRIEND_REQUEST_SENT'
  | 'NONE';

export type Report = {
  __typename?: 'Report';
  adminNote?: Maybe<Scalars['String']['output']>;
  /** The disputed rating (GAME-13). */
  attendanceCheck?: Maybe<AttendanceCheck>;
  body?: Maybe<Scalars['String']['output']>;
  /** Set on every ABUSE report. */
  category?: Maybe<ReportCategory>;
  /** Messages in the attached copy of the conversation; the copy itself is `reportConversation` (D-087). */
  conversationMessageCount: Scalars['Int']['output'];
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['ID']['output'];
  reported: AdminPlayer;
  reporter: AdminPlayer;
  reporterMessage?: Maybe<Scalars['String']['output']>;
  resolvedAt?: Maybe<Scalars['DateTime']['output']>;
  resolvedBy?: Maybe<AdminPlayer>;
  status: ReportStatus;
  type: ReportType;
};

/** SEC-02, D-086. */
export type ReportCategory =
  | 'FAKE_ACCOUNT'
  | 'HARASSMENT'
  | 'OTHER'
  | 'SPAM';

/** D-087: the note stays in the panel; the message goes to the reporter with the notifications module. */
export type ReportDecisionInput = {
  adminNote: Scalars['String']['input'];
  reporterMessage?: InputMaybe<Scalars['String']['input']>;
};

/** A message from the copy of a conversation attached to a report (D-048). */
export type ReportMessage = {
  __typename?: 'ReportMessage';
  author: AdminPlayer;
  /** Null once the author's account is deleted. */
  body?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
};

/** Admin lists are paged by 25, 50 or 100 (`pageSize`); `total` counts every match (D-087, D-088). */
export type ReportPage = {
  __typename?: 'ReportPage';
  items: Array<Report>;
  total: Scalars['Int']['output'];
};

export type ReportPlayerInput = {
  /** At most 500 characters; required for OTHER (D-086). */
  body?: InputMaybe<Scalars['String']['input']>;
  category: ReportCategory;
  /** Set when reporting from a conversation; its content is attached (SEC-02). */
  fromConversation?: InputMaybe<Scalars['Boolean']['input']>;
  playerId: Scalars['ID']['input'];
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

export type RescheduleInvitationInput = {
  /** Defaults to the current club. */
  clubId?: InputMaybe<Scalars['ID']['input']>;
  slotEnd: Scalars['DateTime']['input'];
  slotStart: Scalars['DateTime']['input'];
};

export type Role =
  | 'ADMIN'
  | 'PLAYER';

/** Times as in SaveRecurringWindowsInput. */
export type SaveOneOffWindowInput = {
  date: Scalars['Date']['input'];
  end: Scalars['LocalTime']['input'];
  replaceWindowId?: InputMaybe<Scalars['ID']['input']>;
  start: Scalars['LocalTime']['input'];
};

/** Times between 06:00 and 24:00 in 30-minute steps, at least an hour long (D-068). */
export type SaveRecurringWindowsInput = {
  end: Scalars['LocalTime']['input'];
  replaceWindowIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  start: Scalars['LocalTime']['input'];
  /** ISO weekdays: 1 = Monday … 7 = Sunday. */
  weekdays: Array<Scalars['Int']['input']>;
};

/** A specific slot in local time (Europe/Warsaw), with the one-off window rules, at any active club (D-075, D-076). */
export type SendInvitationInput = {
  clubId: Scalars['ID']['input'];
  date: Scalars['Date']['input'];
  end: Scalars['LocalTime']['input'];
  inviteeId: Scalars['ID']['input'];
  start: Scalars['LocalTime']['input'];
};

/** Sort order of an admin list (D-087). */
export type SortDirection =
  | 'ASC'
  | 'DESC';

export type SuggestClubInput = {
  city: Scalars['String']['input'];
  name: Scalars['String']['input'];
};

export type SuspendPlayerInput = {
  adminNote?: InputMaybe<Scalars['String']['input']>;
  /** Sent to the player; required for OTHER, at most 500 characters. */
  details?: InputMaybe<Scalars['String']['input']>;
  reason: ReportCategory;
  /** Set when suspending from a report: the report is confirmed with the note and message below. */
  reportId?: InputMaybe<Scalars['ID']['input']>;
  reporterMessage?: InputMaybe<Scalars['String']['input']>;
};

/** The Today screen (GAME-09). */
export type Today = {
  __typename?: 'Today';
  /** Accepted invitations that have not finished yet, soonest first. */
  arrangedGames: Array<Invitation>;
  /** Pending invitations waiting for my answer. */
  awaitingMyResponse: Array<Invitation>;
  /** Pending invitations I sent. */
  awaitingTheirResponse: Array<Invitation>;
  /** Ratings I still have to give. */
  pendingRatings: Array<AttendanceCheck>;
};

/** PRO-02: the whole form with the clubs; a new level counts level ratings anew (D-093, D-100). */
export type UpdateProfileInput = {
  activities: Array<Activity>;
  /** Trimmed; empty or missing removes it (D-102). */
  bio?: InputMaybe<Scalars['String']['input']>;
  /** 1–10 active clubs; replaces the declared ones. */
  clubIds: Array<Scalars['ID']['input']>;
  displayName: Scalars['String']['input'];
  level: PlayerLevel;
  playingSince: Scalars['Date']['input'];
  preferredSide: PreferredSide;
};

export type WeeklyTime = {
  __typename?: 'WeeklyTime';
  end: Scalars['LocalTime']['output'];
  start: Scalars['LocalTime']['output'];
  /** ISO weekday: 1 = Monday … 7 = Sunday. */
  weekday: Scalars['Int']['output'];
};



export type ResolverTypeWrapper<T> = Promise<T> | T;


export type ResolverWithResolve<TResult, TParent, TContext, TArgs> = {
  resolve: ResolverFn<TResult, TParent, TContext, TArgs>;
};
export type Resolver<TResult, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> = ResolverFn<TResult, TParent, TContext, TArgs> | ResolverWithResolve<TResult, TParent, TContext, TArgs>;

export type ResolverFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => Promise<TResult> | TResult;

export type SubscriptionSubscribeFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => AsyncIterable<TResult> | Promise<AsyncIterable<TResult>>;

export type SubscriptionResolveFn<TResult, TParent, TContext, TArgs> = (
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;

export interface SubscriptionSubscriberObject<TResult, TKey extends string, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<{ [key in TKey]: TResult }, TParent, TContext, TArgs>;
  resolve?: SubscriptionResolveFn<TResult, { [key in TKey]: TResult }, TContext, TArgs>;
}

export interface SubscriptionResolverObject<TResult, TParent, TContext, TArgs> {
  subscribe: SubscriptionSubscribeFn<any, TParent, TContext, TArgs>;
  resolve: SubscriptionResolveFn<TResult, any, TContext, TArgs>;
}

export type SubscriptionObject<TResult, TKey extends string, TParent, TContext, TArgs> =
  | SubscriptionSubscriberObject<TResult, TKey, TParent, TContext, TArgs>
  | SubscriptionResolverObject<TResult, TParent, TContext, TArgs>;

export type SubscriptionResolver<TResult, TKey extends string, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> =
  | ((...args: any[]) => SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>)
  | SubscriptionObject<TResult, TKey, TParent, TContext, TArgs>;

export type TypeResolveFn<TTypes, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>> = (
  parent: TParent,
  context: TContext,
  info: GraphQLResolveInfo
) => Maybe<TTypes> | Promise<Maybe<TTypes>>;

export type IsTypeOfResolverFn<T = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>> = (obj: T, context: TContext, info: GraphQLResolveInfo) => boolean | Promise<boolean>;

export type NextResolverFn<T> = () => Promise<T>;

export type DirectiveResolverFn<TResult = Record<PropertyKey, never>, TParent = Record<PropertyKey, never>, TContext = Record<PropertyKey, never>, TArgs = Record<PropertyKey, never>> = (
  next: NextResolverFn<TResult>,
  parent: TParent,
  args: TArgs,
  context: TContext,
  info: GraphQLResolveInfo
) => TResult | Promise<TResult>;



/** Mapping of union types */
export type ResolversUnionTypes<_RefType extends Record<string, unknown>> = {
  ConversationEntry:
    | ( InvitationModel )
    | ( MessageModel )
  ;
};


/** Mapping between all available schema types and the resolvers types */
export type ResolversTypes = {
  Absence: ResolverTypeWrapper<AbsenceViewModel>;
  AccountStatus: AccountStatus;
  Activity: Activity;
  Admin: ResolverTypeWrapper<AdminViewModel>;
  AdminAction: ResolverTypeWrapper<AdminActionModel>;
  AdminActionPage: ResolverTypeWrapper<Omit<AdminActionPage, 'items'> & { items: Array<ResolversTypes['AdminAction']> }>;
  AdminActionType: AdminActionType;
  AdminAlerts: ResolverTypeWrapper<AdminAlerts>;
  AdminClub: ResolverTypeWrapper<ClubModel>;
  AdminClubPage: ResolverTypeWrapper<Omit<AdminClubPage, 'items'> & { items: Array<ResolversTypes['AdminClub']> }>;
  AdminDescription: ResolverTypeWrapper<AdminDescriptionViewModel>;
  AdminDescriptionPage: ResolverTypeWrapper<Omit<AdminDescriptionPage, 'items'> & { items: Array<ResolversTypes['AdminDescription']> }>;
  AdminPhoto: ResolverTypeWrapper<AdminPhotoViewModel>;
  AdminPhotoPage: ResolverTypeWrapper<Omit<AdminPhotoPage, 'items'> & { items: Array<ResolversTypes['AdminPhoto']> }>;
  AdminPlayer: ResolverTypeWrapper<PlayerModel>;
  AdminPlayerPage: ResolverTypeWrapper<Omit<AdminPlayerPage, 'items'> & { items: Array<ResolversTypes['AdminPlayer']> }>;
  AttendanceCheck: ResolverTypeWrapper<AttendanceCheckModel>;
  AttendanceCheckKind: AttendanceCheckKind;
  AttendanceCheckStatus: AttendanceCheckStatus;
  AttendanceSummary: ResolverTypeWrapper<AttendanceSummary>;
  Availability: ResolverTypeWrapper<Omit<Availability, 'clubs' | 'oneOffWindows' | 'recurringWindows'> & { clubs: Array<ResolversTypes['Club']>, oneOffWindows: Array<ResolversTypes['OneOffWindow']>, recurringWindows: Array<ResolversTypes['RecurringWindow']> }>;
  AvailablePlayer: ResolverTypeWrapper<Omit<AvailablePlayer, 'player'> & { player: ResolversTypes['Player'] }>;
  AvailablePlayersInput: AvailablePlayersInput;
  Boolean: ResolverTypeWrapper<Scalars['Boolean']['output']>;
  Club: ResolverTypeWrapper<ClubModel>;
  ClubInput: ClubInput;
  ClubPlayer: ResolverTypeWrapper<Omit<ClubPlayer, 'player'> & { player: ResolversTypes['Player'] }>;
  ClubPlayersInput: ClubPlayersInput;
  ClubSortField: ClubSortField;
  ClubSuggestion: ResolverTypeWrapper<ClubSuggestionModel>;
  ClubSuggestionStatus: ClubSuggestionStatus;
  CompleteOnboardingInput: CompleteOnboardingInput;
  ContentCategory: ContentCategory;
  ContentCheckDecision: ContentCheckDecision;
  ContentStatus: ContentStatus;
  Conversation: ResolverTypeWrapper<ConversationViewModel>;
  ConversationEntry: ResolverTypeWrapper<ResolversUnionTypes<ResolversTypes>['ConversationEntry']>;
  ConversationEntryPage: ResolverTypeWrapper<Omit<ConversationEntryPage, 'entries'> & { entries: Array<ResolversTypes['ConversationEntry']> }>;
  Date: ResolverTypeWrapper<Scalars['Date']['output']>;
  DateTime: ResolverTypeWrapper<Scalars['DateTime']['output']>;
  DemoEvent: ResolverTypeWrapper<DemoEventModel>;
  DemoEventKind: DemoEventKind;
  DemoVisit: ResolverTypeWrapper<DemoVisit>;
  DemoVisitPage: ResolverTypeWrapper<DemoVisitPage>;
  DescriptionFilter: DescriptionFilter;
  DescriptionReview: ResolverTypeWrapper<ProfileDescriptionModel>;
  DevicePlatform: DevicePlatform;
  ErrorCode: ErrorCode;
  FreeTime: ResolverTypeWrapper<FreeTime>;
  FreeTogether: ResolverTypeWrapper<FreeTogether>;
  FriendRequest: ResolverTypeWrapper<FriendRequestModel>;
  FriendRequestStatus: FriendRequestStatus;
  FriendRequests: ResolverTypeWrapper<Omit<FriendRequests, 'incoming' | 'outgoing'> & { incoming: Array<ResolversTypes['FriendRequest']>, outgoing: Array<ResolversTypes['FriendRequest']> }>;
  GameHistoryEntry: ResolverTypeWrapper<Omit<GameHistoryEntry, 'invitation' | 'player'> & { invitation: ResolversTypes['Invitation'], player: ResolversTypes['Player'] }>;
  GameHistoryPage: ResolverTypeWrapper<Omit<GameHistoryPage, 'entries'> & { entries: Array<ResolversTypes['GameHistoryEntry']> }>;
  ID: ResolverTypeWrapper<Scalars['ID']['output']>;
  Int: ResolverTypeWrapper<Scalars['Int']['output']>;
  Invitation: ResolverTypeWrapper<InvitationModel>;
  InvitationBox: InvitationBox;
  InvitationPhase: InvitationPhase;
  InvitationReason: InvitationReason;
  InvitationStatus: InvitationStatus;
  LevelAssessment: LevelAssessment;
  LevelAssessmentSummary: ResolverTypeWrapper<LevelAssessmentSummary>;
  LocalTime: ResolverTypeWrapper<Scalars['LocalTime']['output']>;
  Locale: Locale;
  Me: ResolverTypeWrapper<PlayerModel>;
  Message: ResolverTypeWrapper<MessageModel>;
  Mutation: ResolverTypeWrapper<Record<PropertyKey, never>>;
  NoShowDisputeAvailability: NoShowDisputeAvailability;
  Notification: ResolverTypeWrapper<NotificationModel>;
  NotificationEvent: NotificationEvent;
  NotificationSetting: ResolverTypeWrapper<NotificationSetting>;
  NotificationType: NotificationType;
  OneOffWindow: ResolverTypeWrapper<OneOffWindowModel>;
  Photo: ResolverTypeWrapper<Photo>;
  PhotoReview: ResolverTypeWrapper<ProfilePhotoModel>;
  Player: ResolverTypeWrapper<PlayerModel>;
  PlayerLevel: PlayerLevel;
  PlayerSortField: PlayerSortField;
  PreferredSide: PreferredSide;
  Query: ResolverTypeWrapper<Record<PropertyKey, never>>;
  RecurringWindow: ResolverTypeWrapper<RecurringWindowModel>;
  Referral: ResolverTypeWrapper<ReferralModel>;
  ReferralPreview: ResolverTypeWrapper<Omit<ReferralPreview, 'creator'> & { creator?: Maybe<ResolversTypes['Player']> }>;
  RegisterPushDeviceInput: RegisterPushDeviceInput;
  Relationship: Relationship;
  Report: ResolverTypeWrapper<ReportModel>;
  ReportCategory: ReportCategory;
  ReportDecisionInput: ReportDecisionInput;
  ReportMessage: ResolverTypeWrapper<ReportMessageViewModel>;
  ReportPage: ResolverTypeWrapper<Omit<ReportPage, 'items'> & { items: Array<ResolversTypes['Report']> }>;
  ReportPlayerInput: ReportPlayerInput;
  ReportSortField: ReportSortField;
  ReportStatus: ReportStatus;
  ReportType: ReportType;
  RescheduleInvitationInput: RescheduleInvitationInput;
  Role: Role;
  SaveOneOffWindowInput: SaveOneOffWindowInput;
  SaveRecurringWindowsInput: SaveRecurringWindowsInput;
  SendInvitationInput: SendInvitationInput;
  SortDirection: SortDirection;
  String: ResolverTypeWrapper<Scalars['String']['output']>;
  SuggestClubInput: SuggestClubInput;
  SuspendPlayerInput: SuspendPlayerInput;
  Today: ResolverTypeWrapper<Omit<Today, 'arrangedGames' | 'awaitingMyResponse' | 'awaitingTheirResponse' | 'pendingRatings'> & { arrangedGames: Array<ResolversTypes['Invitation']>, awaitingMyResponse: Array<ResolversTypes['Invitation']>, awaitingTheirResponse: Array<ResolversTypes['Invitation']>, pendingRatings: Array<ResolversTypes['AttendanceCheck']> }>;
  UpdateProfileInput: UpdateProfileInput;
  WeeklyTime: ResolverTypeWrapper<WeeklyTime>;
};

/** Mapping between all available schema types and the resolvers parents */
export type ResolversParentTypes = {
  Absence: AbsenceViewModel;
  Admin: AdminViewModel;
  AdminAction: AdminActionModel;
  AdminActionPage: Omit<AdminActionPage, 'items'> & { items: Array<ResolversParentTypes['AdminAction']> };
  AdminAlerts: AdminAlerts;
  AdminClub: ClubModel;
  AdminClubPage: Omit<AdminClubPage, 'items'> & { items: Array<ResolversParentTypes['AdminClub']> };
  AdminDescription: AdminDescriptionViewModel;
  AdminDescriptionPage: Omit<AdminDescriptionPage, 'items'> & { items: Array<ResolversParentTypes['AdminDescription']> };
  AdminPhoto: AdminPhotoViewModel;
  AdminPhotoPage: Omit<AdminPhotoPage, 'items'> & { items: Array<ResolversParentTypes['AdminPhoto']> };
  AdminPlayer: PlayerModel;
  AdminPlayerPage: Omit<AdminPlayerPage, 'items'> & { items: Array<ResolversParentTypes['AdminPlayer']> };
  AttendanceCheck: AttendanceCheckModel;
  AttendanceSummary: AttendanceSummary;
  Availability: Omit<Availability, 'clubs' | 'oneOffWindows' | 'recurringWindows'> & { clubs: Array<ResolversParentTypes['Club']>, oneOffWindows: Array<ResolversParentTypes['OneOffWindow']>, recurringWindows: Array<ResolversParentTypes['RecurringWindow']> };
  AvailablePlayer: Omit<AvailablePlayer, 'player'> & { player: ResolversParentTypes['Player'] };
  AvailablePlayersInput: AvailablePlayersInput;
  Boolean: Scalars['Boolean']['output'];
  Club: ClubModel;
  ClubInput: ClubInput;
  ClubPlayer: Omit<ClubPlayer, 'player'> & { player: ResolversParentTypes['Player'] };
  ClubPlayersInput: ClubPlayersInput;
  ClubSuggestion: ClubSuggestionModel;
  CompleteOnboardingInput: CompleteOnboardingInput;
  Conversation: ConversationViewModel;
  ConversationEntry: ResolversUnionTypes<ResolversParentTypes>['ConversationEntry'];
  ConversationEntryPage: Omit<ConversationEntryPage, 'entries'> & { entries: Array<ResolversParentTypes['ConversationEntry']> };
  Date: Scalars['Date']['output'];
  DateTime: Scalars['DateTime']['output'];
  DemoEvent: DemoEventModel;
  DemoVisit: DemoVisit;
  DemoVisitPage: DemoVisitPage;
  DescriptionReview: ProfileDescriptionModel;
  FreeTime: FreeTime;
  FreeTogether: FreeTogether;
  FriendRequest: FriendRequestModel;
  FriendRequests: Omit<FriendRequests, 'incoming' | 'outgoing'> & { incoming: Array<ResolversParentTypes['FriendRequest']>, outgoing: Array<ResolversParentTypes['FriendRequest']> };
  GameHistoryEntry: Omit<GameHistoryEntry, 'invitation' | 'player'> & { invitation: ResolversParentTypes['Invitation'], player: ResolversParentTypes['Player'] };
  GameHistoryPage: Omit<GameHistoryPage, 'entries'> & { entries: Array<ResolversParentTypes['GameHistoryEntry']> };
  ID: Scalars['ID']['output'];
  Int: Scalars['Int']['output'];
  Invitation: InvitationModel;
  LevelAssessmentSummary: LevelAssessmentSummary;
  LocalTime: Scalars['LocalTime']['output'];
  Me: PlayerModel;
  Message: MessageModel;
  Mutation: Record<PropertyKey, never>;
  Notification: NotificationModel;
  NotificationSetting: NotificationSetting;
  OneOffWindow: OneOffWindowModel;
  Photo: Photo;
  PhotoReview: ProfilePhotoModel;
  Player: PlayerModel;
  Query: Record<PropertyKey, never>;
  RecurringWindow: RecurringWindowModel;
  Referral: ReferralModel;
  ReferralPreview: Omit<ReferralPreview, 'creator'> & { creator?: Maybe<ResolversParentTypes['Player']> };
  RegisterPushDeviceInput: RegisterPushDeviceInput;
  Report: ReportModel;
  ReportDecisionInput: ReportDecisionInput;
  ReportMessage: ReportMessageViewModel;
  ReportPage: Omit<ReportPage, 'items'> & { items: Array<ResolversParentTypes['Report']> };
  ReportPlayerInput: ReportPlayerInput;
  RescheduleInvitationInput: RescheduleInvitationInput;
  SaveOneOffWindowInput: SaveOneOffWindowInput;
  SaveRecurringWindowsInput: SaveRecurringWindowsInput;
  SendInvitationInput: SendInvitationInput;
  String: Scalars['String']['output'];
  SuggestClubInput: SuggestClubInput;
  SuspendPlayerInput: SuspendPlayerInput;
  Today: Omit<Today, 'arrangedGames' | 'awaitingMyResponse' | 'awaitingTheirResponse' | 'pendingRatings'> & { arrangedGames: Array<ResolversParentTypes['Invitation']>, awaitingMyResponse: Array<ResolversParentTypes['Invitation']>, awaitingTheirResponse: Array<ResolversParentTypes['Invitation']>, pendingRatings: Array<ResolversParentTypes['AttendanceCheck']> };
  UpdateProfileInput: UpdateProfileInput;
  WeeklyTime: WeeklyTime;
};

export type AbsenceResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Absence'] = ResolversParentTypes['Absence']> = {
  dispute?: Resolver<ResolversTypes['NoShowDisputeAvailability'], ParentType, ContextType>;
  disputeUntil?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  invitation?: Resolver<ResolversTypes['Invitation'], ParentType, ContextType>;
  nextDisputeAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
};

export type AdminResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Admin'] = ResolversParentTypes['Admin']> = {
  grantedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  grantedBy?: Resolver<Maybe<ResolversTypes['AdminPlayer']>, ParentType, ContextType>;
  player?: Resolver<ResolversTypes['AdminPlayer'], ParentType, ContextType>;
};

export type AdminActionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AdminAction'] = ResolversParentTypes['AdminAction']> = {
  action?: Resolver<ResolversTypes['AdminActionType'], ParentType, ContextType>;
  admin?: Resolver<ResolversTypes['AdminPlayer'], ParentType, ContextType>;
  changedFields?: Resolver<Array<ResolversTypes['String']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  note?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  reason?: Resolver<Maybe<ResolversTypes['ReportCategory']>, ParentType, ContextType>;
  targetClub?: Resolver<Maybe<ResolversTypes['AdminClub']>, ParentType, ContextType>;
  targetPlayer?: Resolver<Maybe<ResolversTypes['AdminPlayer']>, ParentType, ContextType>;
  targetReport?: Resolver<Maybe<ResolversTypes['Report']>, ParentType, ContextType>;
};

export type AdminActionPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AdminActionPage'] = ResolversParentTypes['AdminActionPage']> = {
  items?: Resolver<Array<ResolversTypes['AdminAction']>, ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type AdminAlertsResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AdminAlerts'] = ResolversParentTypes['AdminAlerts']> = {
  descriptionsToReview?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  openReports?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pendingClubSuggestions?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  pendingPhotos?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type AdminClubResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AdminClub'] = ResolversParentTypes['AdminClub']> = {
  active?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  address?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  city?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  playerCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type AdminClubPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AdminClubPage'] = ResolversParentTypes['AdminClubPage']> = {
  items?: Resolver<Array<ResolversTypes['AdminClub']>, ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type AdminDescriptionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AdminDescription'] = ResolversParentTypes['AdminDescription']> = {
  checkCategories?: Resolver<Array<ResolversTypes['ContentCategory']>, ParentType, ContextType>;
  checkDecision?: Resolver<Maybe<ResolversTypes['ContentCheckDecision']>, ParentType, ContextType>;
  checkReason?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  decidedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  player?: Resolver<ResolversTypes['AdminPlayer'], ParentType, ContextType>;
  reviewRequestedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['ContentStatus'], ParentType, ContextType>;
  text?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type AdminDescriptionPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AdminDescriptionPage'] = ResolversParentTypes['AdminDescriptionPage']> = {
  items?: Resolver<Array<ResolversTypes['AdminDescription']>, ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type AdminPhotoResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AdminPhoto'] = ResolversParentTypes['AdminPhoto']> = {
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  photo?: Resolver<ResolversTypes['Photo'], ParentType, ContextType>;
  player?: Resolver<ResolversTypes['AdminPlayer'], ParentType, ContextType>;
};

export type AdminPhotoPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AdminPhotoPage'] = ResolversParentTypes['AdminPhotoPage']> = {
  items?: Resolver<Array<ResolversTypes['AdminPhoto']>, ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type AdminPlayerResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AdminPlayer'] = ResolversParentTypes['AdminPlayer']> = {
  areNoShowDisputesBlocked?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  attendance?: Resolver<ResolversTypes['AttendanceSummary'], ParentType, ContextType>;
  clubs?: Resolver<Array<ResolversTypes['Club']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  displayName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  email?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  noShowDisputes?: Resolver<Array<ResolversTypes['Report']>, ParentType, ContextType>;
  recentNoShowDisputes?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  reportsAgainst?: Resolver<Array<ResolversTypes['Report']>, ParentType, ContextType>;
  role?: Resolver<ResolversTypes['Role'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['AccountStatus'], ParentType, ContextType>;
  suspendedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  suspensionCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  suspensionDetails?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  suspensionReason?: Resolver<Maybe<ResolversTypes['ReportCategory']>, ParentType, ContextType>;
};

export type AdminPlayerPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AdminPlayerPage'] = ResolversParentTypes['AdminPlayerPage']> = {
  items?: Resolver<Array<ResolversTypes['AdminPlayer']>, ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type AttendanceCheckResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AttendanceCheck'] = ResolversParentTypes['AttendanceCheck']> = {
  attended?: Resolver<Maybe<ResolversTypes['Boolean']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  invitation?: Resolver<ResolversTypes['Invitation'], ParentType, ContextType>;
  kind?: Resolver<ResolversTypes['AttendanceCheckKind'], ParentType, ContextType>;
  levelAssessment?: Resolver<Maybe<ResolversTypes['LevelAssessment']>, ParentType, ContextType>;
  ratedPlayer?: Resolver<ResolversTypes['Player'], ParentType, ContextType>;
  requestedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['AttendanceCheckStatus'], ParentType, ContextType>;
  submittedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
};

export type AttendanceSummaryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AttendanceSummary'] = ResolversParentTypes['AttendanceSummary']> = {
  attended?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  rated?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type AvailabilityResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Availability'] = ResolversParentTypes['Availability']> = {
  clubs?: Resolver<Array<ResolversTypes['Club']>, ParentType, ContextType>;
  oneOffWindows?: Resolver<Array<ResolversTypes['OneOffWindow']>, ParentType, ContextType>;
  pausedUntil?: Resolver<Maybe<ResolversTypes['Date']>, ParentType, ContextType>;
  recurringWindows?: Resolver<Array<ResolversTypes['RecurringWindow']>, ParentType, ContextType>;
};

export type AvailablePlayerResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['AvailablePlayer'] = ResolversParentTypes['AvailablePlayer']> = {
  free?: Resolver<Array<ResolversTypes['FreeTime']>, ParentType, ContextType>;
  hasPendingInvitation?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  player?: Resolver<ResolversTypes['Player'], ParentType, ContextType>;
};

export type ClubResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Club'] = ResolversParentTypes['Club']> = {
  address?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  city?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type ClubPlayerResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ClubPlayer'] = ResolversParentTypes['ClubPlayer']> = {
  player?: Resolver<ResolversTypes['Player'], ParentType, ContextType>;
  recurringWindows?: Resolver<Array<ResolversTypes['WeeklyTime']>, ParentType, ContextType>;
};

export type ClubSuggestionResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ClubSuggestion'] = ResolversParentTypes['ClubSuggestion']> = {
  city?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  club?: Resolver<Maybe<ResolversTypes['Club']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  name?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  resolvedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['ClubSuggestionStatus'], ParentType, ContextType>;
  submittedBy?: Resolver<ResolversTypes['Player'], ParentType, ContextType>;
};

export type ConversationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Conversation'] = ResolversParentTypes['Conversation']> = {
  canWrite?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  entries?: Resolver<ResolversTypes['ConversationEntryPage'], ParentType, ContextType, RequireFields<ConversationEntriesArgs, 'first'>>;
  entriesAfter?: Resolver<Array<ResolversTypes['ConversationEntry']>, ParentType, ContextType, RequireFields<ConversationEntriesAfterArgs, 'after'>>;
  hasUnread?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  id?: Resolver<Maybe<ResolversTypes['ID']>, ParentType, ContextType>;
  isWaitingForReply?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  lastActivityAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  lastMessage?: Resolver<Maybe<ResolversTypes['Message']>, ParentType, ContextType>;
  otherPlayer?: Resolver<ResolversTypes['Player'], ParentType, ContextType>;
};

export type ConversationEntryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ConversationEntry'] = ResolversParentTypes['ConversationEntry']> = {
  __resolveType: TypeResolveFn<'Invitation' | 'Message', ParentType, ContextType>;
};

export type ConversationEntryPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ConversationEntryPage'] = ResolversParentTypes['ConversationEntryPage']> = {
  entries?: Resolver<Array<ResolversTypes['ConversationEntry']>, ParentType, ContextType>;
  newestCursor?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  olderCursor?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export interface DateScalarConfig extends GraphQLScalarTypeConfig<ResolversTypes['Date'], any> {
  name: 'Date';
}

export interface DateTimeScalarConfig extends GraphQLScalarTypeConfig<ResolversTypes['DateTime'], any> {
  name: 'DateTime';
}

export type DemoEventResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['DemoEvent'] = ResolversParentTypes['DemoEvent']> = {
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  errorCode?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  kind?: Resolver<ResolversTypes['DemoEventKind'], ParentType, ContextType>;
  operation?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type DemoVisitResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['DemoVisit'] = ResolversParentTypes['DemoVisit']> = {
  actionCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  lastEventAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  rejectedCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  startedAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export type DemoVisitPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['DemoVisitPage'] = ResolversParentTypes['DemoVisitPage']> = {
  items?: Resolver<Array<ResolversTypes['DemoVisit']>, ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type DescriptionReviewResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['DescriptionReview'] = ResolversParentTypes['DescriptionReview']> = {
  canRequestReview?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  rejectedCategory?: Resolver<Maybe<ResolversTypes['ContentCategory']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['ContentStatus'], ParentType, ContextType>;
  text?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type FreeTimeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['FreeTime'] = ResolversParentTypes['FreeTime']> = {
  end?: Resolver<ResolversTypes['LocalTime'], ParentType, ContextType>;
  start?: Resolver<ResolversTypes['LocalTime'], ParentType, ContextType>;
};

export type FreeTogetherResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['FreeTogether'] = ResolversParentTypes['FreeTogether']> = {
  date?: Resolver<ResolversTypes['Date'], ParentType, ContextType>;
  end?: Resolver<ResolversTypes['LocalTime'], ParentType, ContextType>;
  players?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  start?: Resolver<ResolversTypes['LocalTime'], ParentType, ContextType>;
};

export type FriendRequestResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['FriendRequest'] = ResolversParentTypes['FriendRequest']> = {
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  receiver?: Resolver<ResolversTypes['Player'], ParentType, ContextType>;
  sender?: Resolver<ResolversTypes['Player'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['FriendRequestStatus'], ParentType, ContextType>;
};

export type FriendRequestsResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['FriendRequests'] = ResolversParentTypes['FriendRequests']> = {
  incoming?: Resolver<Array<ResolversTypes['FriendRequest']>, ParentType, ContextType>;
  outgoing?: Resolver<Array<ResolversTypes['FriendRequest']>, ParentType, ContextType>;
};

export type GameHistoryEntryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['GameHistoryEntry'] = ResolversParentTypes['GameHistoryEntry']> = {
  invitation?: Resolver<ResolversTypes['Invitation'], ParentType, ContextType>;
  player?: Resolver<ResolversTypes['Player'], ParentType, ContextType>;
};

export type GameHistoryPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['GameHistoryPage'] = ResolversParentTypes['GameHistoryPage']> = {
  entries?: Resolver<Array<ResolversTypes['GameHistoryEntry']>, ParentType, ContextType>;
  nextCursor?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
};

export type InvitationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Invitation'] = ResolversParentTypes['Invitation']> = {
  cancellationMessage?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  club?: Resolver<ResolversTypes['Club'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  invitee?: Resolver<ResolversTypes['Player'], ParentType, ContextType>;
  inviter?: Resolver<ResolversTypes['Player'], ParentType, ContextType>;
  isNew?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  myRating?: Resolver<Maybe<ResolversTypes['AttendanceCheck']>, ParentType, ContextType>;
  nextInvitation?: Resolver<Maybe<ResolversTypes['Invitation']>, ParentType, ContextType>;
  phase?: Resolver<Maybe<ResolversTypes['InvitationPhase']>, ParentType, ContextType>;
  previousInvitation?: Resolver<Maybe<ResolversTypes['Invitation']>, ParentType, ContextType>;
  reason?: Resolver<Maybe<ResolversTypes['InvitationReason']>, ParentType, ContextType>;
  slotEnd?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  slotStart?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  status?: Resolver<ResolversTypes['InvitationStatus'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type LevelAssessmentSummaryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['LevelAssessmentSummary'] = ResolversParentTypes['LevelAssessmentSummary']> = {
  correct?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  rated?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  shouldBeHigher?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  shouldBeLower?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export interface LocalTimeScalarConfig extends GraphQLScalarTypeConfig<ResolversTypes['LocalTime'], any> {
  name: 'LocalTime';
}

export type MeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Me'] = ResolversParentTypes['Me']> = {
  adminAlerts?: Resolver<Maybe<ResolversTypes['AdminAlerts']>, ParentType, ContextType>;
  availability?: Resolver<ResolversTypes['Availability'], ParentType, ContextType>;
  descriptionReview?: Resolver<Maybe<ResolversTypes['DescriptionReview']>, ParentType, ContextType>;
  email?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  emailVerified?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  followers?: Resolver<Array<ResolversTypes['Player']>, ParentType, ContextType>;
  following?: Resolver<Array<ResolversTypes['Player']>, ParentType, ContextType>;
  friendRequests?: Resolver<ResolversTypes['FriendRequests'], ParentType, ContextType>;
  friends?: Resolver<Array<ResolversTypes['Player']>, ParentType, ContextType>;
  hasFriendRequests?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  hasNewInvitations?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  hasScheduleUpdates?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  hasUnreadMessages?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  hasUnreadNotifications?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isDemo?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  locale?: Resolver<Maybe<ResolversTypes['Locale']>, ParentType, ContextType>;
  notificationSettings?: Resolver<Array<ResolversTypes['NotificationSetting']>, ParentType, ContextType>;
  onboardingCompleted?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  photoReview?: Resolver<Maybe<ResolversTypes['PhotoReview']>, ParentType, ContextType>;
  profile?: Resolver<ResolversTypes['Player'], ParentType, ContextType>;
  referralLink?: Resolver<ResolversTypes['Referral'], ParentType, ContextType>;
  role?: Resolver<ResolversTypes['Role'], ParentType, ContextType>;
};

export type MessageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Message'] = ResolversParentTypes['Message']> = {
  author?: Resolver<ResolversTypes['Player'], ParentType, ContextType>;
  body?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  __isTypeOf?: IsTypeOfResolverFn<ParentType, ContextType>;
};

export type MutationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Mutation'] = ResolversParentTypes['Mutation']> = {
  acceptInvitation?: Resolver<ResolversTypes['Invitation'], ParentType, ContextType, RequireFields<MutationAcceptInvitationArgs, 'id'>>;
  acceptReferralAsFriend?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationAcceptReferralAsFriendArgs, 'token'>>;
  approveDescription?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationApproveDescriptionArgs, 'id'>>;
  approvePhoto?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationApprovePhotoArgs, 'id'>>;
  block?: Resolver<ResolversTypes['Player'], ParentType, ContextType, RequireFields<MutationBlockArgs, 'playerId'>>;
  blockNoShowDisputes?: Resolver<ResolversTypes['AdminPlayer'], ParentType, ContextType, RequireFields<MutationBlockNoShowDisputesArgs, 'playerId'>>;
  cancelFriendRequest?: Resolver<ResolversTypes['FriendRequest'], ParentType, ContextType, RequireFields<MutationCancelFriendRequestArgs, 'id'>>;
  cancelInvitation?: Resolver<ResolversTypes['Invitation'], ParentType, ContextType, RequireFields<MutationCancelInvitationArgs, 'id'>>;
  closeAbsence?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationCloseAbsenceArgs, 'attendanceCheckId'>>;
  completeOnboarding?: Resolver<ResolversTypes['Me'], ParentType, ContextType, RequireFields<MutationCompleteOnboardingArgs, 'input'>>;
  completeTeam?: Resolver<Array<ResolversTypes['Invitation']>, ParentType, ContextType, RequireFields<MutationCompleteTeamArgs, 'acceptedInvitationId'>>;
  confirmReport?: Resolver<ResolversTypes['Report'], ParentType, ContextType, RequireFields<MutationConfirmReportArgs, 'id' | 'input'>>;
  createClub?: Resolver<ResolversTypes['AdminClub'], ParentType, ContextType, RequireFields<MutationCreateClubArgs, 'input'>>;
  declineInvitation?: Resolver<ResolversTypes['Invitation'], ParentType, ContextType, RequireFields<MutationDeclineInvitationArgs, 'id'>>;
  deleteAccount?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationDeleteAccountArgs, 'displayName'>>;
  deleteOneOffWindow?: Resolver<ResolversTypes['Availability'], ParentType, ContextType, RequireFields<MutationDeleteOneOffWindowArgs, 'id'>>;
  deletePlayer?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationDeletePlayerArgs, 'displayName' | 'id'>>;
  deleteRecurringWindows?: Resolver<ResolversTypes['Availability'], ParentType, ContextType, RequireFields<MutationDeleteRecurringWindowsArgs, 'ids'>>;
  disputeNoShow?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationDisputeNoShowArgs, 'attendanceCheckId' | 'body' | 'includeConversation'>>;
  follow?: Resolver<ResolversTypes['Player'], ParentType, ContextType, RequireFields<MutationFollowArgs, 'playerId'>>;
  grantAdmin?: Resolver<ResolversTypes['Admin'], ParentType, ContextType, RequireFields<MutationGrantAdminArgs, 'playerId'>>;
  markConversationRead?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationMarkConversationReadArgs, 'playerId'>>;
  markInvitationsSeen?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationMarkInvitationsSeenArgs, 'ids'>>;
  markNotificationsRead?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, Partial<MutationMarkNotificationsReadArgs>>;
  pauseAvailability?: Resolver<ResolversTypes['Availability'], ParentType, ContextType, RequireFields<MutationPauseAvailabilityArgs, 'declinePending' | 'until'>>;
  rateInvitee?: Resolver<ResolversTypes['AttendanceCheck'], ParentType, ContextType, RequireFields<MutationRateInviteeArgs, 'attendanceCheckId' | 'attended'>>;
  rateInviter?: Resolver<ResolversTypes['AttendanceCheck'], ParentType, ContextType, RequireFields<MutationRateInviterArgs, 'attendanceCheckId' | 'levelAssessment'>>;
  regenerateReferralLink?: Resolver<ResolversTypes['Referral'], ParentType, ContextType>;
  registerPushDevice?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationRegisterPushDeviceArgs, 'input'>>;
  rejectDescription?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationRejectDescriptionArgs, 'category' | 'id'>>;
  rejectPhoto?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationRejectPhotoArgs, 'id'>>;
  rejectReport?: Resolver<ResolversTypes['Report'], ParentType, ContextType, RequireFields<MutationRejectReportArgs, 'id' | 'input'>>;
  removeFriend?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationRemoveFriendArgs, 'playerId'>>;
  removeProfilePhoto?: Resolver<ResolversTypes['Me'], ParentType, ContextType>;
  reportPlayer?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationReportPlayerArgs, 'input'>>;
  requestDescriptionReview?: Resolver<ResolversTypes['Me'], ParentType, ContextType>;
  rescheduleInvitation?: Resolver<ResolversTypes['Invitation'], ParentType, ContextType, RequireFields<MutationRescheduleInvitationArgs, 'id' | 'input'>>;
  resolveClubSuggestion?: Resolver<ResolversTypes['ClubSuggestion'], ParentType, ContextType, RequireFields<MutationResolveClubSuggestionArgs, 'accept' | 'id'>>;
  respondToFriendRequest?: Resolver<ResolversTypes['FriendRequest'], ParentType, ContextType, RequireFields<MutationRespondToFriendRequestArgs, 'accept' | 'id'>>;
  restorePlayer?: Resolver<ResolversTypes['AdminPlayer'], ParentType, ContextType, RequireFields<MutationRestorePlayerArgs, 'id'>>;
  resumeAvailability?: Resolver<ResolversTypes['Availability'], ParentType, ContextType>;
  revokeAdmin?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationRevokeAdminArgs, 'playerId'>>;
  saveOneOffWindow?: Resolver<ResolversTypes['Availability'], ParentType, ContextType, RequireFields<MutationSaveOneOffWindowArgs, 'input'>>;
  saveRecurringWindows?: Resolver<ResolversTypes['Availability'], ParentType, ContextType, RequireFields<MutationSaveRecurringWindowsArgs, 'input'>>;
  sendFriendRequest?: Resolver<ResolversTypes['FriendRequest'], ParentType, ContextType, RequireFields<MutationSendFriendRequestArgs, 'playerId'>>;
  sendInvitation?: Resolver<ResolversTypes['Invitation'], ParentType, ContextType, RequireFields<MutationSendInvitationArgs, 'input'>>;
  sendMessage?: Resolver<ResolversTypes['Message'], ParentType, ContextType, RequireFields<MutationSendMessageArgs, 'body' | 'playerId'>>;
  setClubActive?: Resolver<ResolversTypes['AdminClub'], ParentType, ContextType, RequireFields<MutationSetClubActiveArgs, 'active' | 'id'>>;
  setLocale?: Resolver<ResolversTypes['Me'], ParentType, ContextType, RequireFields<MutationSetLocaleArgs, 'locale'>>;
  setMyClubs?: Resolver<ResolversTypes['Availability'], ParentType, ContextType, RequireFields<MutationSetMyClubsArgs, 'clubIds'>>;
  setNotificationEnabled?: Resolver<Array<ResolversTypes['NotificationSetting']>, ParentType, ContextType, RequireFields<MutationSetNotificationEnabledArgs, 'enabled' | 'type'>>;
  suggestClub?: Resolver<ResolversTypes['ClubSuggestion'], ParentType, ContextType, RequireFields<MutationSuggestClubArgs, 'input'>>;
  suspendPlayer?: Resolver<ResolversTypes['AdminPlayer'], ParentType, ContextType, RequireFields<MutationSuspendPlayerArgs, 'id' | 'input'>>;
  unblock?: Resolver<ResolversTypes['Player'], ParentType, ContextType, RequireFields<MutationUnblockArgs, 'playerId'>>;
  unblockNoShowDisputes?: Resolver<ResolversTypes['AdminPlayer'], ParentType, ContextType, RequireFields<MutationUnblockNoShowDisputesArgs, 'playerId'>>;
  unfollow?: Resolver<ResolversTypes['Player'], ParentType, ContextType, RequireFields<MutationUnfollowArgs, 'playerId'>>;
  unregisterPushDevice?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType, RequireFields<MutationUnregisterPushDeviceArgs, 'expoPushToken'>>;
  updateClub?: Resolver<ResolversTypes['AdminClub'], ParentType, ContextType, RequireFields<MutationUpdateClubArgs, 'id' | 'input'>>;
  updateProfile?: Resolver<ResolversTypes['Me'], ParentType, ContextType, RequireFields<MutationUpdateProfileArgs, 'input'>>;
};

export type NotificationResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Notification'] = ResolversParentTypes['Notification']> = {
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  event?: Resolver<ResolversTypes['NotificationEvent'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  invitation?: Resolver<Maybe<ResolversTypes['Invitation']>, ParentType, ContextType>;
  isRead?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  player?: Resolver<Maybe<ResolversTypes['Player']>, ParentType, ContextType>;
  reportedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
};

export type NotificationSettingResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['NotificationSetting'] = ResolversParentTypes['NotificationSetting']> = {
  enabled?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  type?: Resolver<ResolversTypes['NotificationType'], ParentType, ContextType>;
};

export type OneOffWindowResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['OneOffWindow'] = ResolversParentTypes['OneOffWindow']> = {
  date?: Resolver<ResolversTypes['Date'], ParentType, ContextType>;
  end?: Resolver<ResolversTypes['LocalTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  start?: Resolver<ResolversTypes['LocalTime'], ParentType, ContextType>;
};

export type PhotoResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Photo'] = ResolversParentTypes['Photo']> = {
  thumbnailUrl?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  url?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type PhotoReviewResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['PhotoReview'] = ResolversParentTypes['PhotoReview']> = {
  photo?: Resolver<Maybe<ResolversTypes['Photo']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['ContentStatus'], ParentType, ContextType>;
};

export type PlayerResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Player'] = ResolversParentTypes['Player']> = {
  activities?: Resolver<Array<ResolversTypes['Activity']>, ParentType, ContextType>;
  attendance?: Resolver<ResolversTypes['AttendanceSummary'], ParentType, ContextType>;
  avatarUrl?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  bio?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  canMessage?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  clubs?: Resolver<Array<ResolversTypes['Club']>, ParentType, ContextType>;
  displayName?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
  followedByMe?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  gamesWithMe?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  isBlockedByMe?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  isDeleted?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  isUnavailable?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
  level?: Resolver<Maybe<ResolversTypes['PlayerLevel']>, ParentType, ContextType>;
  levelAssessment?: Resolver<ResolversTypes['LevelAssessmentSummary'], ParentType, ContextType>;
  photo?: Resolver<Maybe<ResolversTypes['Photo']>, ParentType, ContextType>;
  playingSince?: Resolver<Maybe<ResolversTypes['Date']>, ParentType, ContextType>;
  preferredSide?: Resolver<Maybe<ResolversTypes['PreferredSide']>, ParentType, ContextType>;
  recurringWindows?: Resolver<Array<ResolversTypes['WeeklyTime']>, ParentType, ContextType>;
  relationship?: Resolver<Maybe<ResolversTypes['Relationship']>, ParentType, ContextType>;
  usuallyCancelsEarly?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
};

export type QueryResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Query'] = ResolversParentTypes['Query']> = {
  absences?: Resolver<Array<ResolversTypes['Absence']>, ParentType, ContextType>;
  adminActions?: Resolver<ResolversTypes['AdminActionPage'], ParentType, ContextType, RequireFields<QueryAdminActionsArgs, 'page' | 'pageSize' | 'sortDirection'>>;
  adminClubs?: Resolver<ResolversTypes['AdminClubPage'], ParentType, ContextType, RequireFields<QueryAdminClubsArgs, 'page' | 'pageSize' | 'sortBy' | 'sortDirection'>>;
  adminDemoVisit?: Resolver<Array<ResolversTypes['DemoEvent']>, ParentType, ContextType, RequireFields<QueryAdminDemoVisitArgs, 'id'>>;
  adminDemoVisits?: Resolver<ResolversTypes['DemoVisitPage'], ParentType, ContextType, RequireFields<QueryAdminDemoVisitsArgs, 'page' | 'pageSize'>>;
  adminDescriptions?: Resolver<ResolversTypes['AdminDescriptionPage'], ParentType, ContextType, RequireFields<QueryAdminDescriptionsArgs, 'filter' | 'page' | 'pageSize'>>;
  adminPhotos?: Resolver<ResolversTypes['AdminPhotoPage'], ParentType, ContextType, RequireFields<QueryAdminPhotosArgs, 'page' | 'pageSize'>>;
  adminPlayers?: Resolver<ResolversTypes['AdminPlayerPage'], ParentType, ContextType, RequireFields<QueryAdminPlayersArgs, 'page' | 'pageSize' | 'sortBy' | 'sortDirection'>>;
  adminReport?: Resolver<ResolversTypes['Report'], ParentType, ContextType, RequireFields<QueryAdminReportArgs, 'id'>>;
  adminReports?: Resolver<ResolversTypes['ReportPage'], ParentType, ContextType, RequireFields<QueryAdminReportsArgs, 'page' | 'pageSize' | 'sortBy' | 'sortDirection'>>;
  admins?: Resolver<Array<ResolversTypes['Admin']>, ParentType, ContextType>;
  availablePlayers?: Resolver<Array<ResolversTypes['AvailablePlayer']>, ParentType, ContextType, RequireFields<QueryAvailablePlayersArgs, 'input'>>;
  clubPlayers?: Resolver<Array<ResolversTypes['ClubPlayer']>, ParentType, ContextType, RequireFields<QueryClubPlayersArgs, 'input'>>;
  clubSuggestions?: Resolver<Array<ResolversTypes['ClubSuggestion']>, ParentType, ContextType, RequireFields<QueryClubSuggestionsArgs, 'status'>>;
  clubs?: Resolver<Array<ResolversTypes['Club']>, ParentType, ContextType, Partial<QueryClubsArgs>>;
  conversation?: Resolver<ResolversTypes['Conversation'], ParentType, ContextType, RequireFields<QueryConversationArgs, 'playerId'>>;
  conversations?: Resolver<Array<ResolversTypes['Conversation']>, ParentType, ContextType>;
  freeTogether?: Resolver<Array<ResolversTypes['FreeTogether']>, ParentType, ContextType, RequireFields<QueryFreeTogetherArgs, 'from' | 'to'>>;
  gameHistory?: Resolver<ResolversTypes['GameHistoryPage'], ParentType, ContextType, RequireFields<QueryGameHistoryArgs, 'first'>>;
  invitation?: Resolver<Maybe<ResolversTypes['Invitation']>, ParentType, ContextType, RequireFields<QueryInvitationArgs, 'id'>>;
  invitations?: Resolver<Array<ResolversTypes['Invitation']>, ParentType, ContextType, Partial<QueryInvitationsArgs>>;
  me?: Resolver<ResolversTypes['Me'], ParentType, ContextType>;
  notifications?: Resolver<Array<ResolversTypes['Notification']>, ParentType, ContextType>;
  pendingRatings?: Resolver<Array<ResolversTypes['AttendanceCheck']>, ParentType, ContextType>;
  player?: Resolver<Maybe<ResolversTypes['Player']>, ParentType, ContextType, RequireFields<QueryPlayerArgs, 'id'>>;
  referral?: Resolver<ResolversTypes['ReferralPreview'], ParentType, ContextType, RequireFields<QueryReferralArgs, 'token'>>;
  reportConversation?: Resolver<Array<ResolversTypes['ReportMessage']>, ParentType, ContextType, RequireFields<QueryReportConversationArgs, 'id'>>;
  today?: Resolver<ResolversTypes['Today'], ParentType, ContextType>;
};

export type RecurringWindowResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['RecurringWindow'] = ResolversParentTypes['RecurringWindow']> = {
  end?: Resolver<ResolversTypes['LocalTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  start?: Resolver<ResolversTypes['LocalTime'], ParentType, ContextType>;
  weekday?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type ReferralResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Referral'] = ResolversParentTypes['Referral']> = {
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  url?: Resolver<ResolversTypes['String'], ParentType, ContextType>;
};

export type ReferralPreviewResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ReferralPreview'] = ResolversParentTypes['ReferralPreview']> = {
  creator?: Resolver<Maybe<ResolversTypes['Player']>, ParentType, ContextType>;
  valid?: Resolver<ResolversTypes['Boolean'], ParentType, ContextType>;
};

export type ReportResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Report'] = ResolversParentTypes['Report']> = {
  adminNote?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  attendanceCheck?: Resolver<Maybe<ResolversTypes['AttendanceCheck']>, ParentType, ContextType>;
  body?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  category?: Resolver<Maybe<ResolversTypes['ReportCategory']>, ParentType, ContextType>;
  conversationMessageCount?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
  id?: Resolver<ResolversTypes['ID'], ParentType, ContextType>;
  reported?: Resolver<ResolversTypes['AdminPlayer'], ParentType, ContextType>;
  reporter?: Resolver<ResolversTypes['AdminPlayer'], ParentType, ContextType>;
  reporterMessage?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  resolvedAt?: Resolver<Maybe<ResolversTypes['DateTime']>, ParentType, ContextType>;
  resolvedBy?: Resolver<Maybe<ResolversTypes['AdminPlayer']>, ParentType, ContextType>;
  status?: Resolver<ResolversTypes['ReportStatus'], ParentType, ContextType>;
  type?: Resolver<ResolversTypes['ReportType'], ParentType, ContextType>;
};

export type ReportMessageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ReportMessage'] = ResolversParentTypes['ReportMessage']> = {
  author?: Resolver<ResolversTypes['AdminPlayer'], ParentType, ContextType>;
  body?: Resolver<Maybe<ResolversTypes['String']>, ParentType, ContextType>;
  createdAt?: Resolver<ResolversTypes['DateTime'], ParentType, ContextType>;
};

export type ReportPageResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['ReportPage'] = ResolversParentTypes['ReportPage']> = {
  items?: Resolver<Array<ResolversTypes['Report']>, ParentType, ContextType>;
  total?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type TodayResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['Today'] = ResolversParentTypes['Today']> = {
  arrangedGames?: Resolver<Array<ResolversTypes['Invitation']>, ParentType, ContextType>;
  awaitingMyResponse?: Resolver<Array<ResolversTypes['Invitation']>, ParentType, ContextType>;
  awaitingTheirResponse?: Resolver<Array<ResolversTypes['Invitation']>, ParentType, ContextType>;
  pendingRatings?: Resolver<Array<ResolversTypes['AttendanceCheck']>, ParentType, ContextType>;
};

export type WeeklyTimeResolvers<ContextType = GraphQLContext, ParentType extends ResolversParentTypes['WeeklyTime'] = ResolversParentTypes['WeeklyTime']> = {
  end?: Resolver<ResolversTypes['LocalTime'], ParentType, ContextType>;
  start?: Resolver<ResolversTypes['LocalTime'], ParentType, ContextType>;
  weekday?: Resolver<ResolversTypes['Int'], ParentType, ContextType>;
};

export type Resolvers<ContextType = GraphQLContext> = {
  Absence?: AbsenceResolvers<ContextType>;
  Admin?: AdminResolvers<ContextType>;
  AdminAction?: AdminActionResolvers<ContextType>;
  AdminActionPage?: AdminActionPageResolvers<ContextType>;
  AdminAlerts?: AdminAlertsResolvers<ContextType>;
  AdminClub?: AdminClubResolvers<ContextType>;
  AdminClubPage?: AdminClubPageResolvers<ContextType>;
  AdminDescription?: AdminDescriptionResolvers<ContextType>;
  AdminDescriptionPage?: AdminDescriptionPageResolvers<ContextType>;
  AdminPhoto?: AdminPhotoResolvers<ContextType>;
  AdminPhotoPage?: AdminPhotoPageResolvers<ContextType>;
  AdminPlayer?: AdminPlayerResolvers<ContextType>;
  AdminPlayerPage?: AdminPlayerPageResolvers<ContextType>;
  AttendanceCheck?: AttendanceCheckResolvers<ContextType>;
  AttendanceSummary?: AttendanceSummaryResolvers<ContextType>;
  Availability?: AvailabilityResolvers<ContextType>;
  AvailablePlayer?: AvailablePlayerResolvers<ContextType>;
  Club?: ClubResolvers<ContextType>;
  ClubPlayer?: ClubPlayerResolvers<ContextType>;
  ClubSuggestion?: ClubSuggestionResolvers<ContextType>;
  Conversation?: ConversationResolvers<ContextType>;
  ConversationEntry?: ConversationEntryResolvers<ContextType>;
  ConversationEntryPage?: ConversationEntryPageResolvers<ContextType>;
  Date?: GraphQLScalarType;
  DateTime?: GraphQLScalarType;
  DemoEvent?: DemoEventResolvers<ContextType>;
  DemoVisit?: DemoVisitResolvers<ContextType>;
  DemoVisitPage?: DemoVisitPageResolvers<ContextType>;
  DescriptionReview?: DescriptionReviewResolvers<ContextType>;
  FreeTime?: FreeTimeResolvers<ContextType>;
  FreeTogether?: FreeTogetherResolvers<ContextType>;
  FriendRequest?: FriendRequestResolvers<ContextType>;
  FriendRequests?: FriendRequestsResolvers<ContextType>;
  GameHistoryEntry?: GameHistoryEntryResolvers<ContextType>;
  GameHistoryPage?: GameHistoryPageResolvers<ContextType>;
  Invitation?: InvitationResolvers<ContextType>;
  LevelAssessmentSummary?: LevelAssessmentSummaryResolvers<ContextType>;
  LocalTime?: GraphQLScalarType;
  Me?: MeResolvers<ContextType>;
  Message?: MessageResolvers<ContextType>;
  Mutation?: MutationResolvers<ContextType>;
  Notification?: NotificationResolvers<ContextType>;
  NotificationSetting?: NotificationSettingResolvers<ContextType>;
  OneOffWindow?: OneOffWindowResolvers<ContextType>;
  Photo?: PhotoResolvers<ContextType>;
  PhotoReview?: PhotoReviewResolvers<ContextType>;
  Player?: PlayerResolvers<ContextType>;
  Query?: QueryResolvers<ContextType>;
  RecurringWindow?: RecurringWindowResolvers<ContextType>;
  Referral?: ReferralResolvers<ContextType>;
  ReferralPreview?: ReferralPreviewResolvers<ContextType>;
  Report?: ReportResolvers<ContextType>;
  ReportMessage?: ReportMessageResolvers<ContextType>;
  ReportPage?: ReportPageResolvers<ContextType>;
  Today?: TodayResolvers<ContextType>;
  WeeklyTime?: WeeklyTimeResolvers<ContextType>;
};

