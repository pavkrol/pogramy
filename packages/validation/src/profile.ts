import { z } from "zod";

import { displayNameSchema } from "./auth.js";

export const MAX_CLUBS = 10;

export const PREFERRED_SIDES = ["LEFT", "RIGHT", "BOTH"] as const;

// D-039
export const EXPERIENCE_RANGES = [
  "LESS_THAN_1_YEAR",
  "ONE_TO_THREE_YEARS",
  "THREE_TO_FIVE_YEARS",
  "MORE_THAN_5_YEARS",
] as const;

export const clubIdsSchema = z
  .array(z.uuid())
  .min(1, "Wybierz co najmniej jeden klub")
  .max(MAX_CLUBS, `Wybierz najwyżej ${MAX_CLUBS} klubów`)
  .refine((ids) => new Set(ids).size === ids.length, "Klub powtarza się na liście");

export const completeOnboardingSchema = z.object({
  displayName: displayNameSchema,
  preferredSide: z.enum(PREFERRED_SIDES, "Wybierz stronę"),
  experience: z.enum(EXPERIENCE_RANGES, "Wybierz, jak długo grasz"),
  hasTournamentExperience: z.boolean("Zaznacz, czy grasz w turniejach"),
  clubIds: clubIdsSchema,
});

export type CompleteOnboardingInput = z.infer<typeof completeOnboardingSchema>;
