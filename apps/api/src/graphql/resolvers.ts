import {
  availablePlayersSchema,
  cancelInvitationSchema,
  clubIdsSchema,
  clubPlayersSchema,
  completeOnboardingSchema,
  freeTogetherSchema,
  invitationsFilterSchema,
  reportPlayerSchema,
  saveOneOffWindowSchema,
  saveRecurringWindowsSchema,
  sendInvitationSchema,
  sendMessageSchema,
  windowIdsSchema,
} from "@pogramy/validation";
import { z } from "zod";

import {
  deleteOneOffWindow,
  deleteRecurringWindows,
  loadAvailability,
  saveOneOffWindow,
  saveRecurringWindows,
  setMyClubs,
} from "../availability/service.js";
import { activeClubs } from "../clubs/service.js";
import { isInvitationEntry } from "../conversations/entries.js";
import {
  canWriteTo,
  conversationWith,
  entriesAfter,
  entriesBefore,
  findConversation,
  hasUnread,
  hasUnreadMessages,
  isWaitingForReply,
  lastMessageOf,
  listConversations,
  markConversationRead,
  sendMessage,
} from "../conversations/service.js";
import { notifiedPartyId, visibleReason } from "../invitations/notified-party.js";
import {
  acceptInvitation,
  cancelInvitation,
  completeTeam,
  declineInvitation,
  hasNewInvitations,
  hasScheduleUpdates,
  listInvitations,
  markInvitationsSeen,
  sendInvitation,
} from "../invitations/service.js";
import { completeOnboarding } from "../players/onboarding.js";
import { playerProfile } from "../players/profile.js";
import { blockPlayer, reportPlayer, unblockPlayer } from "../safety/service.js";
import { availablePlayers, clubPlayers, freeTogether } from "../search/service.js";
import { viewerIdOf } from "./context.js";
import { parseInput } from "./errors.js";
import type { Resolvers } from "./generated/resolvers-types.js";
import { DateScalar, DateTimeScalar, LocalTimeScalar } from "./scalars.js";

// A foreign key always points at an existing row; null would mean a broken database.
const requireLoaded = <T>(row: T | null): T => {
  if (row === null) {
    throw new Error("Missing related row");
  }
  return row;
};

export const resolvers: Resolvers = {
  DateTime: DateTimeScalar,
  Date: DateScalar,
  LocalTime: LocalTimeScalar,

  Query: {
    me: (_parent, _args, context) =>
      context.db.player.findUniqueOrThrow({ where: { id: viewerIdOf(context) } }),
    clubs: (_parent, { city }, { db }) => activeClubs(db, city),
    availablePlayers: async (_parent, { input }, context) =>
      availablePlayers(
        context.db,
        viewerIdOf(context),
        await context.loaders.relationsOfViewer(),
        parseInput(availablePlayersSchema, input),
      ),
    player: async (_parent, { id }, context) =>
      playerProfile(
        context.db,
        viewerIdOf(context),
        await context.loaders.relationsOfViewer(),
        parseInput(z.object({ id: z.uuid() }), { id }).id,
      ),
    invitations: (_parent, args, context) =>
      listInvitations(context.db, viewerIdOf(context), parseInput(invitationsFilterSchema, args)),
    conversations: (_parent, _args, context) => listConversations(context.db, viewerIdOf(context)),
    conversation: async (_parent, args, context) =>
      conversationWith(
        context.db,
        viewerIdOf(context),
        await context.loaders.relationsOfViewer(),
        parseInput(z.object({ playerId: z.uuid() }), args).playerId,
      ),
    freeTogether: async (_parent, args, context) =>
      freeTogether(
        context.db,
        viewerIdOf(context),
        await context.loaders.relationsOfViewer(),
        parseInput(freeTogetherSchema, args),
      ),
    clubPlayers: async (_parent, { input }, context) =>
      clubPlayers(
        context.db,
        viewerIdOf(context),
        await context.loaders.relationsOfViewer(),
        parseInput(clubPlayersSchema, input),
      ),
  },

  Mutation: {
    completeOnboarding: (_parent, { input }, context) =>
      completeOnboarding(
        context.db,
        viewerIdOf(context),
        parseInput(completeOnboardingSchema, input),
      ),
    setMyClubs: (_parent, args, context) =>
      setMyClubs(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ clubIds: clubIdsSchema }), args).clubIds,
      ),
    saveRecurringWindows: (_parent, { input }, context) =>
      saveRecurringWindows(
        context.db,
        viewerIdOf(context),
        parseInput(saveRecurringWindowsSchema, input),
      ),
    deleteRecurringWindows: (_parent, args, context) =>
      deleteRecurringWindows(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ ids: windowIdsSchema }), args).ids,
      ),
    saveOneOffWindow: (_parent, { input }, context) =>
      saveOneOffWindow(context.db, viewerIdOf(context), parseInput(saveOneOffWindowSchema, input)),
    sendInvitation: (_parent, { input }, context) =>
      sendInvitation(context.db, viewerIdOf(context), parseInput(sendInvitationSchema, input)),
    acceptInvitation: (_parent, args, context) =>
      acceptInvitation(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ id: z.uuid() }), args).id,
      ),
    declineInvitation: (_parent, args, context) =>
      declineInvitation(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ id: z.uuid() }), args).id,
      ),
    markInvitationsSeen: (_parent, args, context) =>
      markInvitationsSeen(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ ids: z.array(z.uuid()).max(100) }), args).ids,
      ),
    cancelInvitation: (_parent, args, context) =>
      cancelInvitation(context.db, viewerIdOf(context), parseInput(cancelInvitationSchema, args)),
    completeTeam: (_parent, args, context) =>
      completeTeam(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ acceptedInvitationId: z.uuid() }), args).acceptedInvitationId,
      ),
    sendMessage: async (_parent, args, context) =>
      sendMessage(
        context.db,
        viewerIdOf(context),
        await context.loaders.relationsOfViewer(),
        parseInput(sendMessageSchema, args),
      ),
    markConversationRead: (_parent, args, context) =>
      markConversationRead(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ playerId: z.uuid() }), args).playerId,
      ),
    block: (_parent, args, context) =>
      blockPlayer(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ playerId: z.uuid() }), args).playerId,
      ),
    unblock: (_parent, args, context) =>
      unblockPlayer(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ playerId: z.uuid() }), args).playerId,
      ),
    reportPlayer: (_parent, { input }, context) =>
      reportPlayer(context.db, viewerIdOf(context), parseInput(reportPlayerSchema, input)),
    deleteOneOffWindow: (_parent, args, context) =>
      deleteOneOffWindow(
        context.db,
        viewerIdOf(context),
        parseInput(z.object({ id: z.uuid() }), args).id,
      ),
  },

  Me: {
    onboardingCompleted: (me) => me.onboardedAt !== null,
    profile: (me) => me,
    availability: (me, _args, { db }) => loadAvailability(db, me.id),
    hasNewInvitations: (me, _args, { db }) => hasNewInvitations(db, me.id),
    hasScheduleUpdates: (me, _args, { db }) => hasScheduleUpdates(db, me.id),
    hasUnreadMessages: (me, _args, { db }) => hasUnreadMessages(db, me.id),
  },

  RecurringWindow: {
    start: (window) => window.startMinute,
    end: (window) => window.endMinute,
  },

  OneOffWindow: {
    date: (window) => window.date.toISOString().slice(0, 10),
    start: (window) => window.startMinute,
    end: (window) => window.endMinute,
  },

  Invitation: {
    inviter: async (invitation, _args, { loaders }) =>
      requireLoaded(await loaders.player.load(invitation.inviterId)),
    invitee: async (invitation, _args, { loaders }) =>
      requireLoaded(await loaders.player.load(invitation.inviteeId)),
    club: async (invitation, _args, { loaders }) =>
      requireLoaded(await loaders.club.load(invitation.clubId)),
    reason: (invitation, _args, context) => visibleReason(invitation, viewerIdOf(context)),
    isNew: (invitation, _args, context) =>
      notifiedPartyId(invitation) === viewerIdOf(context) && invitation.seenAt === null,
  },

  Conversation: {
    id: (view) => view.row?.id ?? null,
    otherPlayer: async (view, _args, { loaders }) =>
      requireLoaded(await loaders.player.load(view.otherId)),
    lastMessage: (view, _args, { db }) => lastMessageOf(db, view),
    lastActivityAt: (view) => view.row?.lastActivityAt ?? null,
    hasUnread: (view, _args, { db }) => hasUnread(db, view),
    canWrite: async (view, _args, { db, loaders }) =>
      canWriteTo(
        db,
        view.viewerId,
        await loaders.relationsOfViewer(),
        requireLoaded(await loaders.player.load(view.otherId)),
        view.row,
      ),
    isWaitingForReply: async (view, _args, { db, loaders }) =>
      isWaitingForReply(
        db,
        view.viewerId,
        await loaders.relationsOfViewer(),
        view.row,
        view.otherId,
      ),
    entries: (view, args, { db }) =>
      entriesBefore(
        db,
        view,
        args.before,
        parseInput(z.object({ first: z.number().int().min(1).max(50) }), { first: args.first })
          .first,
      ),
    entriesAfter: (view, args, { db }) => entriesAfter(db, view, args.after),
  },

  ConversationEntry: {
    __resolveType: (entry) => (isInvitationEntry(entry) ? "Invitation" : "Message"),
  },

  Message: {
    author: async (message, _args, { loaders }) =>
      requireLoaded(await loaders.player.load(message.authorId)),
  },

  Player: {
    playingSince: (player) => player.playingSince?.toISOString().slice(0, 10) ?? null,
    clubs: (player, _args, { loaders }) => loaders.clubs.load(player.id),
    relationship: (player, _args, { loaders }) => loaders.relationship.load(player.id),
    followedByMe: (player, _args, { loaders }) => loaders.followedByMe.load(player.id),
    recurringWindows: (player, _args, { loaders }) => loaders.recurringWindows.load(player.id),
    canMessage: async (player, _args, context) => {
      const viewerId = viewerIdOf(context);
      return canWriteTo(
        context.db,
        viewerId,
        await context.loaders.relationsOfViewer(),
        player,
        await findConversation(context.db, viewerId, player.id),
      );
    },
    isDeleted: (player) => player.deletedAt !== null,
    isUnavailable: (player) => player.deletedAt !== null || player.suspendedAt !== null,
    isBlockedByMe: async (player, _args, { loaders }) =>
      (await loaders.relationsOfViewer()).blockedByMeIds.has(player.id),
  },
};
