import { z } from "zod";

import { REPORT_CATEGORIES } from "./safety.js";

// D-087: the database has the same limits.
export const ADMIN_PAGE_SIZES = [25, 50, 100] as const;
export const ADMIN_PAGE_SIZE = ADMIN_PAGE_SIZES[0];
export const MAX_ADMIN_NOTE_LENGTH = 1000;
export const MAX_SUSPENSION_DETAILS_LENGTH = 500;

const optionalText = (max: number, message: string) =>
  z.string().trim().max(max, message).optional().nullable();

const adminNote = z
  .string()
  .trim()
  .min(1, "Napisz notatkę")
  .max(MAX_ADMIN_NOTE_LENGTH, `Notatka może mieć najwyżej ${MAX_ADMIN_NOTE_LENGTH} znaków`);

const reporterMessage = optionalText(
  MAX_ADMIN_NOTE_LENGTH,
  `Wiadomość może mieć najwyżej ${MAX_ADMIN_NOTE_LENGTH} znaków`,
);

export const adminListSchema = z.object({
  search: z.string().trim().max(100).optional().nullable(),
  page: z.number().int().min(1).max(10_000).default(1),
  pageSize: z
    .number()
    .refine((size) => ADMIN_PAGE_SIZES.some((allowed) => allowed === size))
    .default(ADMIN_PAGE_SIZE),
});

export const sortDirectionSchema = z.enum(["ASC", "DESC"]);

export const reportSortSchema = z.object({
  sortBy: z.enum(["CREATED_AT", "REPORTED", "STATUS"]).default("CREATED_AT"),
  sortDirection: sortDirectionSchema.default("DESC"),
});

export const playerSortSchema = z.object({
  sortBy: z.enum(["NAME", "EMAIL", "CREATED_AT", "STATUS"]).default("CREATED_AT"),
  sortDirection: sortDirectionSchema.default("DESC"),
});

export const clubSortSchema = z.object({
  sortBy: z.enum(["NAME", "CITY", "PLAYERS", "STATUS"]).default("NAME"),
  sortDirection: sortDirectionSchema.default("ASC"),
});

export const actionSortSchema = z.object({ sortDirection: sortDirectionSchema.default("DESC") });

export const reportDecisionSchema = z.object({ adminNote, reporterMessage });

export const suspendPlayerSchema = z
  .object({
    reason: z.enum(REPORT_CATEGORIES, "Wybierz powód"),
    details: optionalText(
      MAX_SUSPENSION_DETAILS_LENGTH,
      `Opis może mieć najwyżej ${MAX_SUSPENSION_DETAILS_LENGTH} znaków`,
    ),
    reportId: z.uuid().optional().nullable(),
    adminNote: adminNote.optional().nullable(),
    reporterMessage,
  })
  .refine((input) => input.reason !== "OTHER" || Boolean(input.details), {
    path: ["details"],
    message: "Opisz powód",
  })
  .refine((input) => !input.reportId || Boolean(input.adminNote), {
    path: ["adminNote"],
    message: "Napisz notatkę",
  });

export const clubSchema = z.object({
  name: z.string().trim().min(1, "Wpisz nazwę").max(100, "Nazwa może mieć najwyżej 100 znaków"),
  city: z.string().trim().min(1, "Wpisz miasto").max(100, "Miasto może mieć najwyżej 100 znaków"),
  address: optionalText(200, "Adres może mieć najwyżej 200 znaków"),
});

export type AdminListInput = z.infer<typeof adminListSchema>;
export type ReportSort = z.infer<typeof reportSortSchema>;
export type PlayerSort = z.infer<typeof playerSortSchema>;
export type ClubSort = z.infer<typeof clubSortSchema>;
export type ActionSort = z.infer<typeof actionSortSchema>;
export type ReportDecisionInput = z.infer<typeof reportDecisionSchema>;
export type SuspendPlayerInput = z.infer<typeof suspendPlayerSchema>;
export type ClubInput = z.infer<typeof clubSchema>;
