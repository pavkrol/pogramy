import { t } from "@lingui/core/macro";
import type { REPORT_CATEGORIES } from "@pogramy/validation";

export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

// D-086: the reasons of a report, also the reasons of a suspension (D-087).
export const REPORT_CATEGORY_LABELS: Record<ReportCategory, string> = {
  get HARASSMENT() {
    return t`Nękanie lub obraźliwe wiadomości`;
  },
  get SPAM() {
    return t`Spam lub oszustwo`;
  },
  get FAKE_ACCOUNT() {
    return t`Fałszywe konto`;
  },
  get OTHER() {
    return t`Inne`;
  },
};
