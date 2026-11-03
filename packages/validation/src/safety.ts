import { z } from "zod";

// D-086: the database has the same limit and requires a description for „Inne”.
export const MAX_REPORT_BODY_LENGTH = 500;

export const REPORT_CATEGORIES = ["HARASSMENT", "SPAM", "FAKE_ACCOUNT", "OTHER"] as const;

export const reportPlayerSchema = z
  .object({
    playerId: z.uuid(),
    fromConversation: z.boolean().default(false),
    category: z.enum(REPORT_CATEGORIES, "Wybierz powód"),
    body: z
      .string()
      .trim()
      .max(MAX_REPORT_BODY_LENGTH, `Opis może mieć najwyżej ${MAX_REPORT_BODY_LENGTH} znaków`)
      .optional(),
  })
  .refine((input) => input.category !== "OTHER" || Boolean(input.body), {
    path: ["body"],
    message: "Opisz, co się stało",
  });

export type ReportPlayerInput = z.infer<typeof reportPlayerSchema>;
