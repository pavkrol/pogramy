import type { AccountStatus, AdminActionType, ReportStatus } from "@/api/admin/queries";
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
};

const CLUB_FIELD_LABELS: Record<string, string> = {
  name: "Nazwa",
  city: "Miasto",
  address: "Adres",
};

export const changedFieldsLabel = (fields: readonly string[]) =>
  fields.map((field) => CLUB_FIELD_LABELS[field] ?? field).join(", ");
