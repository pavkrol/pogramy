import {
  availablePlayersSchema,
  clubIdsSchema,
  clubPlayersSchema,
  completeOnboardingSchema,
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
import { sendInvitation } from "../invitations/service.js";
import { completeOnboarding } from "../players/onboarding.js";
import { playerProfile } from "../players/profile.js";
import { availablePlayers, clubPlayers } from "../search/service.js";
import { viewerIdOf } from "./context.js";
import { parseInput } from "./errors.js";
import type { Resolvers } from "./generated/resolvers-types.js";
import { DateScalar, DateTimeScalar, LocalTimeScalar } from "./scalars.js";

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

  Player: {
    playingSince: (player) => player.playingSince?.toISOString().slice(0, 10) ?? null,
    clubs: (player, _args, { loaders }) => loaders.clubs.load(player.id),
    relationship: (player, _args, { loaders }) => loaders.relationship.load(player.id),
    followedByMe: (player, _args, { loaders }) => loaders.followedByMe.load(player.id),
    recurringWindows: (player, _args, { loaders }) => loaders.recurringWindows.load(player.id),
  },
};
