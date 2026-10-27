/* eslint-disable */
import * as types from './graphql.js';



/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "fragment AvailabilityFields on Availability {\n  clubs {\n    id\n    name\n    city\n    address\n  }\n  recurringWindows {\n    id\n    weekday\n    start\n    end\n  }\n  oneOffWindows {\n    id\n    date\n    start\n    end\n  }\n}\n\nquery MyAvailability {\n  me {\n    id\n    availability {\n      ...AvailabilityFields\n    }\n  }\n}\n\nmutation SaveRecurringWindows($input: SaveRecurringWindowsInput!) {\n  saveRecurringWindows(input: $input) {\n    ...AvailabilityFields\n  }\n}\n\nmutation DeleteRecurringWindows($ids: [ID!]!) {\n  deleteRecurringWindows(ids: $ids) {\n    ...AvailabilityFields\n  }\n}\n\nmutation SaveOneOffWindow($input: SaveOneOffWindowInput!) {\n  saveOneOffWindow(input: $input) {\n    ...AvailabilityFields\n  }\n}\n\nmutation DeleteOneOffWindow($id: ID!) {\n  deleteOneOffWindow(id: $id) {\n    ...AvailabilityFields\n  }\n}\n\nmutation SetMyClubs($clubIds: [ID!]!) {\n  setMyClubs(clubIds: $clubIds) {\n    ...AvailabilityFields\n  }\n}": typeof types.AvailabilityFieldsFragmentDoc,
    "query Clubs {\n  clubs {\n    id\n    name\n    city\n    address\n  }\n}": typeof types.ClubsDocument,
    "mutation SendInvitation($input: SendInvitationInput!) {\n  sendInvitation(input: $input) {\n    id\n    status\n  }\n}\n\nfragment InvitationCard on Invitation {\n  id\n  status\n  reason\n  cancellationMessage\n  slotStart\n  slotEnd\n  isNew\n  club {\n    id\n    name\n  }\n  inviter {\n    id\n    displayName\n  }\n  invitee {\n    id\n    displayName\n  }\n}\n\nquery Invitations($box: InvitationBox, $status: [InvitationStatus!], $from: Date, $to: Date) {\n  invitations(box: $box, status: $status, from: $from, to: $to) {\n    ...InvitationCard\n  }\n}\n\nmutation AcceptInvitation($id: ID!) {\n  acceptInvitation(id: $id) {\n    id\n    status\n  }\n}\n\nmutation DeclineInvitation($id: ID!) {\n  declineInvitation(id: $id) {\n    id\n    status\n  }\n}\n\nmutation MarkInvitationsSeen($ids: [ID!]!) {\n  markInvitationsSeen(ids: $ids)\n}\n\nmutation CancelInvitation($id: ID!, $message: String) {\n  cancelInvitation(id: $id, message: $message) {\n    id\n    status\n  }\n}\n\nmutation CompleteTeam($acceptedInvitationId: ID!) {\n  completeTeam(acceptedInvitationId: $acceptedInvitationId) {\n    id\n    status\n  }\n}": typeof types.SendInvitationDocument,
    "query Me {\n  me {\n    id\n    onboardingCompleted\n    hasNewInvitations\n    hasScheduleUpdates\n    profile {\n      id\n      displayName\n    }\n  }\n}": typeof types.MeDocument,
    "mutation CompleteOnboarding($input: CompleteOnboardingInput!) {\n  completeOnboarding(input: $input) {\n    id\n    onboardingCompleted\n  }\n}": typeof types.CompleteOnboardingDocument,
    "query Player($id: ID!) {\n  player(id: $id) {\n    id\n    displayName\n    level\n    preferredSide\n    playingSince\n    tournamentExperience\n    relationship\n    followedByMe\n    clubs {\n      id\n      name\n    }\n    recurringWindows {\n      weekday\n      start\n      end\n    }\n  }\n}": typeof types.PlayerDocument,
    "query AvailablePlayers($input: AvailablePlayersInput!) {\n  availablePlayers(input: $input) {\n    player {\n      id\n      displayName\n      level\n      preferredSide\n      relationship\n      followedByMe\n    }\n    free {\n      start\n      end\n    }\n    hasPendingInvitation\n  }\n}\n\nquery ClubPlayers($input: ClubPlayersInput!) {\n  clubPlayers(input: $input) {\n    player {\n      id\n      displayName\n      level\n      preferredSide\n      relationship\n      followedByMe\n      clubs {\n        id\n        name\n      }\n    }\n    recurringWindows {\n      weekday\n      start\n      end\n    }\n  }\n}": typeof types.AvailablePlayersDocument,
};
const documents: Documents = {
    "fragment AvailabilityFields on Availability {\n  clubs {\n    id\n    name\n    city\n    address\n  }\n  recurringWindows {\n    id\n    weekday\n    start\n    end\n  }\n  oneOffWindows {\n    id\n    date\n    start\n    end\n  }\n}\n\nquery MyAvailability {\n  me {\n    id\n    availability {\n      ...AvailabilityFields\n    }\n  }\n}\n\nmutation SaveRecurringWindows($input: SaveRecurringWindowsInput!) {\n  saveRecurringWindows(input: $input) {\n    ...AvailabilityFields\n  }\n}\n\nmutation DeleteRecurringWindows($ids: [ID!]!) {\n  deleteRecurringWindows(ids: $ids) {\n    ...AvailabilityFields\n  }\n}\n\nmutation SaveOneOffWindow($input: SaveOneOffWindowInput!) {\n  saveOneOffWindow(input: $input) {\n    ...AvailabilityFields\n  }\n}\n\nmutation DeleteOneOffWindow($id: ID!) {\n  deleteOneOffWindow(id: $id) {\n    ...AvailabilityFields\n  }\n}\n\nmutation SetMyClubs($clubIds: [ID!]!) {\n  setMyClubs(clubIds: $clubIds) {\n    ...AvailabilityFields\n  }\n}": types.AvailabilityFieldsFragmentDoc,
    "query Clubs {\n  clubs {\n    id\n    name\n    city\n    address\n  }\n}": types.ClubsDocument,
    "mutation SendInvitation($input: SendInvitationInput!) {\n  sendInvitation(input: $input) {\n    id\n    status\n  }\n}\n\nfragment InvitationCard on Invitation {\n  id\n  status\n  reason\n  cancellationMessage\n  slotStart\n  slotEnd\n  isNew\n  club {\n    id\n    name\n  }\n  inviter {\n    id\n    displayName\n  }\n  invitee {\n    id\n    displayName\n  }\n}\n\nquery Invitations($box: InvitationBox, $status: [InvitationStatus!], $from: Date, $to: Date) {\n  invitations(box: $box, status: $status, from: $from, to: $to) {\n    ...InvitationCard\n  }\n}\n\nmutation AcceptInvitation($id: ID!) {\n  acceptInvitation(id: $id) {\n    id\n    status\n  }\n}\n\nmutation DeclineInvitation($id: ID!) {\n  declineInvitation(id: $id) {\n    id\n    status\n  }\n}\n\nmutation MarkInvitationsSeen($ids: [ID!]!) {\n  markInvitationsSeen(ids: $ids)\n}\n\nmutation CancelInvitation($id: ID!, $message: String) {\n  cancelInvitation(id: $id, message: $message) {\n    id\n    status\n  }\n}\n\nmutation CompleteTeam($acceptedInvitationId: ID!) {\n  completeTeam(acceptedInvitationId: $acceptedInvitationId) {\n    id\n    status\n  }\n}": types.SendInvitationDocument,
    "query Me {\n  me {\n    id\n    onboardingCompleted\n    hasNewInvitations\n    hasScheduleUpdates\n    profile {\n      id\n      displayName\n    }\n  }\n}": types.MeDocument,
    "mutation CompleteOnboarding($input: CompleteOnboardingInput!) {\n  completeOnboarding(input: $input) {\n    id\n    onboardingCompleted\n  }\n}": types.CompleteOnboardingDocument,
    "query Player($id: ID!) {\n  player(id: $id) {\n    id\n    displayName\n    level\n    preferredSide\n    playingSince\n    tournamentExperience\n    relationship\n    followedByMe\n    clubs {\n      id\n      name\n    }\n    recurringWindows {\n      weekday\n      start\n      end\n    }\n  }\n}": types.PlayerDocument,
    "query AvailablePlayers($input: AvailablePlayersInput!) {\n  availablePlayers(input: $input) {\n    player {\n      id\n      displayName\n      level\n      preferredSide\n      relationship\n      followedByMe\n    }\n    free {\n      start\n      end\n    }\n    hasPendingInvitation\n  }\n}\n\nquery ClubPlayers($input: ClubPlayersInput!) {\n  clubPlayers(input: $input) {\n    player {\n      id\n      displayName\n      level\n      preferredSide\n      relationship\n      followedByMe\n      clubs {\n        id\n        name\n      }\n    }\n    recurringWindows {\n      weekday\n      start\n      end\n    }\n  }\n}": types.AvailablePlayersDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "fragment AvailabilityFields on Availability {\n  clubs {\n    id\n    name\n    city\n    address\n  }\n  recurringWindows {\n    id\n    weekday\n    start\n    end\n  }\n  oneOffWindows {\n    id\n    date\n    start\n    end\n  }\n}\n\nquery MyAvailability {\n  me {\n    id\n    availability {\n      ...AvailabilityFields\n    }\n  }\n}\n\nmutation SaveRecurringWindows($input: SaveRecurringWindowsInput!) {\n  saveRecurringWindows(input: $input) {\n    ...AvailabilityFields\n  }\n}\n\nmutation DeleteRecurringWindows($ids: [ID!]!) {\n  deleteRecurringWindows(ids: $ids) {\n    ...AvailabilityFields\n  }\n}\n\nmutation SaveOneOffWindow($input: SaveOneOffWindowInput!) {\n  saveOneOffWindow(input: $input) {\n    ...AvailabilityFields\n  }\n}\n\nmutation DeleteOneOffWindow($id: ID!) {\n  deleteOneOffWindow(id: $id) {\n    ...AvailabilityFields\n  }\n}\n\nmutation SetMyClubs($clubIds: [ID!]!) {\n  setMyClubs(clubIds: $clubIds) {\n    ...AvailabilityFields\n  }\n}"): typeof import('./graphql.js').AvailabilityFieldsFragmentDoc;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "query Clubs {\n  clubs {\n    id\n    name\n    city\n    address\n  }\n}"): typeof import('./graphql.js').ClubsDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "mutation SendInvitation($input: SendInvitationInput!) {\n  sendInvitation(input: $input) {\n    id\n    status\n  }\n}\n\nfragment InvitationCard on Invitation {\n  id\n  status\n  reason\n  cancellationMessage\n  slotStart\n  slotEnd\n  isNew\n  club {\n    id\n    name\n  }\n  inviter {\n    id\n    displayName\n  }\n  invitee {\n    id\n    displayName\n  }\n}\n\nquery Invitations($box: InvitationBox, $status: [InvitationStatus!], $from: Date, $to: Date) {\n  invitations(box: $box, status: $status, from: $from, to: $to) {\n    ...InvitationCard\n  }\n}\n\nmutation AcceptInvitation($id: ID!) {\n  acceptInvitation(id: $id) {\n    id\n    status\n  }\n}\n\nmutation DeclineInvitation($id: ID!) {\n  declineInvitation(id: $id) {\n    id\n    status\n  }\n}\n\nmutation MarkInvitationsSeen($ids: [ID!]!) {\n  markInvitationsSeen(ids: $ids)\n}\n\nmutation CancelInvitation($id: ID!, $message: String) {\n  cancelInvitation(id: $id, message: $message) {\n    id\n    status\n  }\n}\n\nmutation CompleteTeam($acceptedInvitationId: ID!) {\n  completeTeam(acceptedInvitationId: $acceptedInvitationId) {\n    id\n    status\n  }\n}"): typeof import('./graphql.js').SendInvitationDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "query Me {\n  me {\n    id\n    onboardingCompleted\n    hasNewInvitations\n    hasScheduleUpdates\n    profile {\n      id\n      displayName\n    }\n  }\n}"): typeof import('./graphql.js').MeDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "mutation CompleteOnboarding($input: CompleteOnboardingInput!) {\n  completeOnboarding(input: $input) {\n    id\n    onboardingCompleted\n  }\n}"): typeof import('./graphql.js').CompleteOnboardingDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "query Player($id: ID!) {\n  player(id: $id) {\n    id\n    displayName\n    level\n    preferredSide\n    playingSince\n    tournamentExperience\n    relationship\n    followedByMe\n    clubs {\n      id\n      name\n    }\n    recurringWindows {\n      weekday\n      start\n      end\n    }\n  }\n}"): typeof import('./graphql.js').PlayerDocument;
/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "query AvailablePlayers($input: AvailablePlayersInput!) {\n  availablePlayers(input: $input) {\n    player {\n      id\n      displayName\n      level\n      preferredSide\n      relationship\n      followedByMe\n    }\n    free {\n      start\n      end\n    }\n    hasPendingInvitation\n  }\n}\n\nquery ClubPlayers($input: ClubPlayersInput!) {\n  clubPlayers(input: $input) {\n    player {\n      id\n      displayName\n      level\n      preferredSide\n      relationship\n      followedByMe\n      clubs {\n        id\n        name\n      }\n    }\n    recurringWindows {\n      weekday\n      start\n      end\n    }\n  }\n}"): typeof import('./graphql.js').AvailablePlayersDocument;


export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}
