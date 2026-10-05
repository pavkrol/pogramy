import { z } from "zod";

import { displayNameSchema } from "./auth.js";

export const MAX_CLUBS = 10;

export const PREFERRED_SIDES = ["LEFT", "RIGHT", "BOTH"] as const;

// D-065, lowest to highest
export const PLAYER_LEVELS = ["D", "C3_C2", "C1_B3", "B2_B1", "A"] as const;

export const TOURNAMENT_EXPERIENCES = ["NEVER", "A_FEW_TIMES", "REGULARLY"] as const;

const PLAYING_SINCE_MIN = "1970-01-01";

const currentWarsawMonth = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Warsaw",
    year: "numeric",
    month: "2-digit",
  }).format(new Date());

// D-065: the first day of a month, from 1970 up to the current month.
export const playingSinceSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])-01$/, "Wybierz miesiąc i rok")
  .refine((date) => date >= PLAYING_SINCE_MIN, "Wybierz rok od 1970")
  .refine((date) => date.slice(0, 7) <= currentWarsawMonth(), "Ta data jest jeszcze przed nami");

export const clubIdsSchema = z
  .array(z.uuid())
  .min(1, "Wybierz co najmniej jeden klub")
  .max(MAX_CLUBS, `Wybierz najwyżej ${MAX_CLUBS} klubów`)
  .refine((ids) => new Set(ids).size === ids.length, "Klub powtarza się na liście");

export const completeOnboardingSchema = z.object({
  displayName: displayNameSchema,
  preferredSide: z.enum(PREFERRED_SIDES, "Wybierz stronę"),
  level: z.enum(PLAYER_LEVELS, "Wybierz poziom"),
  playingSince: playingSinceSchema,
  tournamentExperience: z.enum(TOURNAMENT_EXPERIENCES, "Zaznacz, jak często grasz w turniejach"),
  clubIds: clubIdsSchema,
});

export type CompleteOnboardingInput = z.infer<typeof completeOnboardingSchema>;
