import { z } from "zod";

import { displayNameSchema } from "./auth.js";

export const MAX_CLUBS = 10;

export const PREFERRED_SIDES = ["LEFT", "RIGHT", "BOTH"] as const;

// D-065, lowest to highest
export const PLAYER_LEVELS = ["D", "C3_C2", "C1_B3", "B2_B1", "A"] as const;

// D-093: „Mecze”, „Treningi”, „Turnieje” (ranked by PZP); any of them, or none.
export const ACTIVITIES = ["MATCH", "TRAINING", "TOURNAMENT"] as const;

const activitiesSchema = z
  .array(z.enum(ACTIVITIES))
  .refine((values) => new Set(values).size === values.length, "Aktywność powtarza się na liście");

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

// D-102: „Opis”, a few sentences; an empty one is stored as none.
export const BIO_MAX_LENGTH = 200;

// D-105: contact data is refused before the model sees the text; the model catches disguised ones.
const CONTACT_PATTERNS = [
  /\b(?:https?:\/\/|www\.)\S+/i,
  /\b[\p{L}\d-]+\.(?:pl|com|eu|net|org|io|app|me|info|link|ly)\b/iu,
  /[^\s@]+@[^\s@]+\.[^\s@]+/,
  /(?:\+?\d[\s.-]?){9,}/,
];

export const hasContactData = (text: string) =>
  CONTACT_PATTERNS.some((pattern) => pattern.test(text));

// D-105: why a description breaks the rules; the same values as `ContentCategory` in the API.
export const CONTENT_CATEGORIES = [
  "VULGAR",
  "SEXUAL",
  "HATE",
  "HARASSMENT",
  "VIOLENCE",
  "CONTACT",
  "ADVERTISING",
  "OTHER",
] as const;

// D-105: the admin's own words to the player, only for OTHER.
export const REJECTION_MESSAGE_MAX_LENGTH = 300;

export const rejectDescriptionSchema = z
  .object({
    category: z.enum(CONTENT_CATEGORIES, "Wybierz powód"),
    message: z
      .string()
      .trim()
      .max(REJECTION_MESSAGE_MAX_LENGTH, `Najwyżej ${REJECTION_MESSAGE_MAX_LENGTH} znaków`)
      .optional(),
  })
  .superRefine(({ category, message }, ctx) => {
    if (category === "OTHER" && !message) {
      ctx.addIssue({ code: "custom", path: ["message"], message: "Napisz wiadomość dla gracza" });
    }
  })
  .transform(({ category, message }) => ({
    category,
    message: category === "OTHER" ? message : undefined,
  }));

export type RejectDescriptionInput = z.infer<typeof rejectDescriptionSchema>;

export const bioSchema = z
  .string()
  .trim()
  .max(BIO_MAX_LENGTH, `Najwyżej ${BIO_MAX_LENGTH} znaków`)
  .refine((text) => !hasContactData(text), "Bez linków, adresów email i numerów telefonów");

export const clubIdsSchema = z
  .array(z.uuid())
  .min(1, "Wybierz co najmniej jeden klub")
  .max(MAX_CLUBS, `Wybierz najwyżej ${MAX_CLUBS} klubów`)
  .refine((ids) => new Set(ids).size === ids.length, "Klub powtarza się na liście");

// PRO-02, D-093, D-100: the same fields as onboarding, clubs included.
export const updateProfileSchema = z.object({
  displayName: displayNameSchema,
  preferredSide: z.enum(PREFERRED_SIDES, "Wybierz stronę"),
  level: z.enum(PLAYER_LEVELS, "Wybierz poziom"),
  playingSince: playingSinceSchema,
  activities: activitiesSchema,
  bio: bioSchema.optional(),
  clubIds: clubIdsSchema,
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const completeOnboardingSchema = updateProfileSchema;

export type CompleteOnboardingInput = z.infer<typeof completeOnboardingSchema>;

// ACC-06, ADM-05, D-093: the account's name typed in again confirms the deletion.
export const deleteAccountSchema = z.object({
  displayName: z.string().trim().min(1, "Wpisz imię"),
});
