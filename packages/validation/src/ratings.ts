import { z } from "zod";

export const LEVEL_ASSESSMENTS = ["CORRECT", "SHOULD_BE_HIGHER", "SHOULD_BE_LOWER"] as const;

// D-091: a rating request expires a week after the game ends.
export const RATING_EXPIRY_DAYS = 7;

// D-091: below this many ratings a measure shows „Nowy gracz”.
export const MIN_RATINGS_SHOWN = 4;

const levelAssessment = z.enum(LEVEL_ASSESSMENTS, "Wybierz ocenę poziomu");

// GAME-10, D-031: no level for a player who did not show up.
export const rateInviteeSchema = z
  .object({
    attendanceCheckId: z.uuid(),
    attended: z.boolean("Wybierz, czy gracz pojawił się na meczu"),
    levelAssessment: levelAssessment.nullish(),
  })
  .refine((input) => !input.attended || Boolean(input.levelAssessment), {
    path: ["levelAssessment"],
    message: "Wybierz ocenę poziomu",
  })
  .refine((input) => input.attended || !input.levelAssessment, {
    path: ["levelAssessment"],
    message: "Poziomu nie ocenia się przy nieobecności",
  });

export type RateInviteeInput = z.infer<typeof rateInviteeSchema>;

// GAME-12
export const rateInviterSchema = z.object({
  attendanceCheckId: z.uuid(),
  levelAssessment,
});

export type RateInviterInput = z.infer<typeof rateInviterSchema>;

// D-092: a dispute within a week of the rating; at most five in 30 days.
export const NO_SHOW_DISPUTE_DAYS = 7;
export const MAX_NO_SHOW_DISPUTES = 5;
export const NO_SHOW_DISPUTE_WINDOW_DAYS = 30;
export const MAX_NO_SHOW_DISPUTE_LENGTH = 500;

// GAME-13, D-092: the description is required; a copy of the pair's conversation only when chosen.
export const disputeNoShowSchema = z.object({
  attendanceCheckId: z.uuid(),
  body: z
    .string()
    .trim()
    .min(1, "Opisz, co się stało")
    .max(
      MAX_NO_SHOW_DISPUTE_LENGTH,
      `Opis może mieć najwyżej ${MAX_NO_SHOW_DISPUTE_LENGTH} znaków`,
    ),
  includeConversation: z.boolean(),
});

export type DisputeNoShowInput = z.infer<typeof disputeNoShowSchema>;
