import { t } from "@lingui/core/macro";

import type { AccountStatus, AdminActionType, ReportStatus } from "@/api/admin/queries";
import { REPORT_CATEGORY_LABELS, type ReportCategory } from "@/shared/lib/report-categories";

type Tone = "warning" | "success" | "neutral";

export const REPORT_STATUS: Record<ReportStatus, { label: string; tone: Tone }> = {
  OPEN: {
    get label() {
      return t`Otwarte`;
    },
    tone: "warning",
  },
  CONFIRMED: {
    get label() {
      return t`Potwierdzone`;
    },
    tone: "success",
  },
  REJECTED: {
    get label() {
      return t`Odrzucone`;
    },
    tone: "neutral",
  },
};

export const ACCOUNT_STATUS: Record<AccountStatus, { label: string; tone: Tone }> = {
  ACTIVE: {
    get label() {
      return t`Aktywne`;
    },
    tone: "success",
  },
  ONBOARDING: {
    get label() {
      return t`W rejestracji`;
    },
    tone: "neutral",
  },
  SUSPENDED: {
    get label() {
      return t`Zawieszone`;
    },
    tone: "warning",
  },
  DELETED: {
    get label() {
      return t`Usunięte`;
    },
    tone: "neutral",
  },
};

export const ACTION_LABELS: Record<AdminActionType, string> = {
  get REPORT_CONFIRMED() {
    return t`Potwierdzenie zgłoszenia`;
  },
  get REPORT_REJECTED() {
    return t`Odrzucenie zgłoszenia`;
  },
  get REPORT_CONVERSATION_VIEWED() {
    return t`Otwarcie kopii rozmowy`;
  },
  get PLAYER_SUSPENDED() {
    return t`Zawieszenie konta`;
  },
  get PLAYER_RESTORED() {
    return t`Przywrócenie konta`;
  },
  get CLUB_CREATED() {
    return t`Dodanie klubu`;
  },
  get CLUB_UPDATED() {
    return t`Edycja klubu`;
  },
  get CLUB_HIDDEN() {
    return t`Ukrycie klubu`;
  },
  get CLUB_SHOWN() {
    return t`Pokazanie klubu`;
  },
  get ADMIN_GRANTED() {
    return t`Nadanie roli admina`;
  },
  get ADMIN_REVOKED() {
    return t`Odebranie roli admina`;
  },
  get NO_SHOW_DISPUTES_BLOCKED() {
    return t`Blokada sporów o nieobecność`;
  },
  get NO_SHOW_DISPUTES_UNBLOCKED() {
    return t`Odblokowanie sporów o nieobecność`;
  },
  get PLAYER_DELETED() {
    return t`Usunięcie konta`;
  },
  get PHOTO_APPROVED() {
    return t`Zatwierdzenie zdjęcia`;
  },
  get PHOTO_REJECTED() {
    return t`Odrzucenie zdjęcia`;
  },
  get DESCRIPTION_APPROVED() {
    return t`Zatwierdzenie opisu`;
  },
  get DESCRIPTION_REJECTED() {
    return t`Odrzucenie opisu`;
  },
};

// D-092: a no-show dispute has no category of its own.
export const reportReason = (report: {
  type: "ABUSE" | "NO_SHOW_DISPUTE";
  category?: ReportCategory | null;
}) => {
  if (report.type === "NO_SHOW_DISPUTE") {
    return t`Spór o nieobecność`;
  }
  return report.category ? REPORT_CATEGORY_LABELS[report.category] : "—";
};

const CLUB_FIELD_LABELS: Record<string, string> = {
  get name() {
    return t`Nazwa`;
  },
  get city() {
    return t`Miasto`;
  },
  get address() {
    return t`Adres`;
  },
};

export const changedFieldsLabel = (fields: readonly string[]) =>
  fields.map((field) => CLUB_FIELD_LABELS[field] ?? field).join(", ");
