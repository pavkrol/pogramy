import type { CompleteOnboardingInput } from "@pogramy/validation";

import type { Db } from "../db.js";
import { DomainError } from "../graphql/errors.js";

// PRO-01, D-024: profile basics and at least one active club, once.
export const completeOnboarding = (db: Db, playerId: string, input: CompleteOnboardingInput) =>
  db.$transaction(async (tx) => {
    const { clubIds, playingSince, ...profile } = input;
    // The onboardedAt condition makes a concurrent second call find nothing to update.
    const { count } = await tx.player.updateMany({
      where: { id: playerId, onboardedAt: null },
      data: {
        ...profile,
        playingSince: new Date(`${playingSince}T00:00:00Z`),
        onboardedAt: new Date(),
      },
    });
    if (count === 0) {
      throw new DomainError("INVALID_STATE", "Onboarding already completed");
    }

    const activeCount = await tx.club.count({ where: { id: { in: clubIds }, active: true } });
    if (activeCount !== clubIds.length) {
      throw new DomainError("VALIDATION_FAILED", "Invalid input", {
        fields: [{ path: "clubIds", message: "Wybierz klub z listy" }],
      });
    }

    await tx.playerClub.createMany({
      data: clubIds.map((clubId) => ({ playerId, clubId })),
      skipDuplicates: true,
    });
    return tx.player.findUniqueOrThrow({ where: { id: playerId } });
  });
