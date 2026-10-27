import {
  availablePlayersSchema,
  cancelInvitationSchema,
  clubIdsSchema,
  clubPlayersSchema,
  completeOnboardingSchema,
  invitationsFilterSchema,
  saveOneOffWindowSchema,
  saveRecurringWindowsSchema,
  sendInvitationSchema,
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
import { notifiedPartyId } from "../invitations/notified-party.js";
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
import { availablePlayers, clubPlayers } from "../search/service.js";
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
    isNew: (invitation, _args, context) =>
      notifiedPartyId(invitation) === viewerIdOf(context) && invitation.seenAt === null,
  },

  Player: {
    playingSince: (player) => player.playingSince?.toISOString().slice(0, 10) ?? null,
    clubs: (player, _args, { loaders }) => loaders.clubs.load(player.id),
    relationship: (player, _args, { loaders }) => loaders.relationship.load(player.id),
    followedByMe: (player, _args, { loaders }) => loaders.followedByMe.load(player.id),
    recurringWindows: (player, _args, { loaders }) => loaders.recurringWindows.load(player.id),
  },
};
