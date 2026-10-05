import { completeOnboardingSchema } from "@pogramy/validation";

import { activeClubs, playerClubs } from "../clubs/service.js";
import { completeOnboarding } from "../players/onboarding.js";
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
  },

  Mutation: {
    completeOnboarding: (_parent, { input }, context) =>
      completeOnboarding(
        context.db,
        viewerIdOf(context),
        parseInput(completeOnboardingSchema, input),
      ),
  },

  Me: {
    onboardingCompleted: (me) => me.onboardedAt !== null,
    profile: (me) => me,
  },

  Player: {
    playingSince: (player) => player.playingSince?.toISOString().slice(0, 10) ?? null,
    clubs: (player, _args, { db }) => playerClubs(db, player.id),
  },
};
