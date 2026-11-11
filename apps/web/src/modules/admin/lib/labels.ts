import type { AccountStatus, AdminActionType, ReportStatus } from "@/api/admin/queries";
import { REPORT_CATEGORY_LABELS, type ReportCategory } from "@/shared/lib/report-categories";

type Tone = "warning" | "success" | "neutral";

export const REPORT_STATUS: Record<ReportStatus, { label: string; tone: Tone }> = {
  OPEN: { label: "Otwarte", tone: "warning" },
  CONFIRMED: { label: "Potwierdzone", tone: "success" },
  REJECTED: { label: "Odrzucone", tone: "neutral" },
};

export const ACCOUNT_STATUS: Record<AccountStatus, { label: string; tone: Tone }> = {
  ACTIVE: { label: "Aktywne", tone: "success" },
  ONBOARDING: { label: "W rejestracji", tone: "neutral" },
  SUSPENDED: { label: "Zawieszone", tone: "warning" },
  DELETED: { label: "Usunięte", tone: "neutral" },
};

export const ACTION_LABELS: Record<AdminActionType, string> = {
  REPORT_CONFIRMED: "Potwierdzenie zgłoszenia",
  REPORT_REJECTED: "Odrzucenie zgłoszenia",
  REPORT_CONVERSATION_VIEWED: "Otwarcie kopii rozmowy",
  PLAYER_SUSPENDED: "Zawieszenie konta",
  PLAYER_RESTORED: "Przywrócenie konta",
  CLUB_CREATED: "Dodanie klubu",
  CLUB_UPDATED: "Edycja klubu",
  CLUB_HIDDEN: "Ukrycie klubu",
  CLUB_SHOWN: "Pokazanie klubu",
  ADMIN_GRANTED: "Nadanie roli admina",
  ADMIN_REVOKED: "Odebranie roli admina",
  NO_SHOW_DISPUTES_BLOCKED: "Blokada sporów o nieobecność",
  NO_SHOW_DISPUTES_UNBLOCKED: "Odblokowanie sporów o nieobecność",
  PLAYER_DELETED: "Usunięcie konta",
};

// D-092: a no-show dispute has no category of its own.
export const reportReason = (report: {
  type: "ABUSE" | "NO_SHOW_DISPUTE";
  category?: ReportCategory | null;
}) => {
  if (report.type === "NO_SHOW_DISPUTE") {
    return "Spór o nieobecność";
  }
  return report.category ? REPORT_CATEGORY_LABELS[report.category] : "—";
};

const CLUB_FIELD_LABELS: Record<string, string> = {
  name: "Nazwa",
  city: "Miasto",
  address: "Adres",
};

export const changedFieldsLabel = (fields: readonly string[]) =>
  fields.map((field) => CLUB_FIELD_LABELS[field] ?? field).join(", ");
