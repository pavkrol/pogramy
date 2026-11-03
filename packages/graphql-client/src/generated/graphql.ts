/* eslint-disable */
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
import type { DocumentTypeDecoration } from '@graphql-typed-document-node/core';
export type AvailablePlayersInput = {
  /** Only the viewer's own clubs. */
  clubIds?: Array<string | number> | null | undefined;
  date: string;
  end?: string | null | undefined;
  start?: string | null | undefined;
};

/**
 * The slot follows the one-off window rules (D-068). Without start and end: the whole day. Without
 * clubIds: all of the viewer's clubs.
 */
export type ClubPlayersInput = {
  /** Only the viewer's own clubs. */
  clubIds?: Array<string | number> | null | undefined;
};

export type CompleteOnboardingInput = {
  clubIds: Array<string | number>;
  displayName: string;
  level: PlayerLevel;
  /** First day of a month, not in the future. */
  playingSince: string;
  preferredSide: PreferredSide;
  tournamentExperience: TournamentExperience;
};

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

/** Declared by the player, lowest to highest (D-065). */
export type PlayerLevel =
  | 'A'
  | 'B2_B1'
  | 'C1_B3'
  | 'C3_C2'
  | 'D';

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

export type ReportPlayerInput = {
  /** At most 500 characters; required for OTHER (D-086). */
  body?: string | null | undefined;
  category: ReportCategory;
  /** Set when reporting from a conversation; its content is attached (SEC-02). */
  fromConversation?: boolean | null | undefined;
  playerId: string | number;
};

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

export type TournamentExperience =
  | 'A_FEW_TIMES'
  | 'NEVER'
  | 'REGULARLY';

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

export type InvitationCardFragment = { id: string, status: InvitationStatus, reason: InvitationReason | null, cancellationMessage: string | null, slotStart: string, slotEnd: string, isNew: boolean, club: { id: string, name: string }, inviter: { id: string, displayName: string }, invitee: { id: string, displayName: string } };

export type InvitationsQueryVariables = Exact<{
  box?: InvitationBox | null | undefined;
  status?: Array<InvitationStatus> | InvitationStatus | null | undefined;
  from?: string | null | undefined;
  to?: string | null | undefined;
}>;


export type InvitationsQuery = { invitations: Array<{ id: string, status: InvitationStatus, reason: InvitationReason | null, cancellationMessage: string | null, slotStart: string, slotEnd: string, isNew: boolean, club: { id: string, name: string }, inviter: { id: string, displayName: string }, invitee: { id: string, displayName: string } }> };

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


export type MeQuery = { me: { id: string, onboardingCompleted: boolean, hasNewInvitations: boolean, hasScheduleUpdates: boolean, hasUnreadMessages: boolean, profile: { id: string, displayName: string } } };

export type ConversationMessageFragment = { id: string, body: string | null, createdAt: string, author: { id: string } };

export type ConversationInvitationFragment = { id: string, status: InvitationStatus, reason: InvitationReason | null, createdAt: string, slotStart: string, slotEnd: string, inviter: { id: string, displayName: string }, club: { id: string, name: string } };

export type ConversationsQueryVariables = Exact<{ [key: string]: never; }>;


export type ConversationsQuery = { conversations: Array<{ id: string | null, lastActivityAt: string | null, hasUnread: boolean, otherPlayer: { id: string, displayName: string, isDeleted: boolean, isUnavailable: boolean }, lastMessage: { id: string, body: string | null, createdAt: string, author: { id: string } } | null }> };

export type ConversationQueryVariables = Exact<{
  playerId: string | number;
  before?: string | null | undefined;
}>;


export type ConversationQuery = { conversation: { id: string | null, canWrite: boolean, isWaitingForReply: boolean, otherPlayer: { id: string, displayName: string, isDeleted: boolean, isUnavailable: boolean, isBlockedByMe: boolean }, entries: { olderCursor: string | null, newestCursor: string | null, entries: Array<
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

export type CompleteOnboardingMutationVariables = Exact<{
  input: CompleteOnboardingInput;
}>;


export type CompleteOnboardingMutation = { completeOnboarding: { id: string, onboardingCompleted: boolean } };

export type PlayerQueryVariables = Exact<{
  id: string | number;
}>;


export type PlayerQuery = { player: { id: string, displayName: string, level: PlayerLevel | null, preferredSide: PreferredSide | null, playingSince: string | null, tournamentExperience: TournamentExperience | null, relationship: Relationship | null, followedByMe: boolean, canMessage: boolean, isBlockedByMe: boolean, clubs: Array<{ id: string, name: string }>, recurringWindows: Array<{ weekday: number, start: string, end: string }> } | null };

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


export type AvailablePlayersQuery = { availablePlayers: Array<{ hasPendingInvitation: boolean, player: { id: string, displayName: string, level: PlayerLevel | null, preferredSide: PreferredSide | null, relationship: Relationship | null, followedByMe: boolean }, free: Array<{ start: string, end: string }> }> };

export type ClubPlayersQueryVariables = Exact<{
  input: ClubPlayersInput;
}>;


export type ClubPlayersQuery = { clubPlayers: Array<{ player: { id: string, displayName: string, level: PlayerLevel | null, preferredSide: PreferredSide | null, relationship: Relationship | null, followedByMe: boolean, clubs: Array<{ id: string, name: string }> }, recurringWindows: Array<{ weekday: number, start: string, end: string }> }> };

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
  }
  invitee {
    id
    displayName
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
  }
  invitee {
    id
    displayName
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
    profile {
      id
      displayName
    }
  }
}
    `) as unknown as TypedDocumentString<MeQuery, MeQueryVariables>;
export const ConversationsDocument = new TypedDocumentString(`
    query Conversations {
  conversations {
    id
    lastActivityAt
    hasUnread
    otherPlayer {
      id
      displayName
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
    level
    preferredSide
    playingSince
    tournamentExperience
    relationship
    followedByMe
    canMessage
    isBlockedByMe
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
    `) as unknown as TypedDocumentString<PlayerQuery, PlayerQueryVariables>;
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
      level
      preferredSide
      relationship
      followedByMe
    }
    free {
      start
      end
    }
    hasPendingInvitation
  }
}
    `) as unknown as TypedDocumentString<AvailablePlayersQuery, AvailablePlayersQueryVariables>;
export const ClubPlayersDocument = new TypedDocumentString(`
    query ClubPlayers($input: ClubPlayersInput!) {
  clubPlayers(input: $input) {
    player {
      id
      displayName
      level
      preferredSide
      relationship
      followedByMe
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
    `) as unknown as TypedDocumentString<ClubPlayersQuery, ClubPlayersQueryVariables>;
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