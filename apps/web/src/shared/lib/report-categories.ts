import type { REPORT_CATEGORIES } from "@pogramy/validation";

export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

// D-086: the reasons of a report, also the reasons of a suspension (D-087).
export const REPORT_CATEGORY_LABELS: Record<ReportCategory, string> = {
  HARASSMENT: "Nękanie lub obraźliwe wiadomości",
  SPAM: "Spam lub oszustwo",
  FAKE_ACCOUNT: "Fałszywe konto",
  OTHER: "Inne",
};
