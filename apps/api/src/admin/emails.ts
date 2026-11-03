import type { Email } from "../email/email.js";
import type { ReportCategory } from "../generated/prisma/client.js";

const REASON_LABELS: Record<ReportCategory, string> = {
  HARASSMENT: "Nękanie lub obraźliwe wiadomości",
  SPAM: "Spam lub oszustwo",
  FAKE_ACCOUNT: "Fałszywe konto",
  OTHER: "Inne",
};

// D-087, DSA art. 17: the reason and how to appeal; replies go to EMAIL_REPLY_TO.
export const suspensionEmail = (
  to: string,
  reason: ReportCategory,
  details: string | null | undefined,
): Email => ({
  to,
  subject: "Twoje konto w Pogramy zostało zawieszone",
  text: [
    "Zawiesiliśmy Twoje konto, więc nie możesz się teraz zalogować.",
    `Powód: ${REASON_LABELS[reason]}${details ? ` — ${details}` : ""}`,
    "Jeśli uważasz, że to pomyłka, odpowiedz na tę wiadomość i napisz dlaczego. Przeczytamy każdą odpowiedź.",
  ].join("\n\n"),
});

const REPORTS = { one: "nowe zgłoszenie", few: "nowe zgłoszenia", many: "nowych zgłoszeń" };

const pluralOf = (count: number) => {
  if (count === 1) {
    return REPORTS.one;
  }
  const lastDigit = count % 10;
  const lastTwo = count % 100;
  return lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)
    ? REPORTS.few
    : REPORTS.many;
};

// SR-PRIV-05: a count and a link, no names or contents.
export const newReportsEmail = (to: string, count: number, webUrl: string): Email => ({
  to,
  subject: "Nowe zgłoszenia do rozpatrzenia",
  text: `W panelu admina czeka ${count} ${pluralOf(count)}:\n${new URL("/admin/reports", webUrl).toString()}`,
});
