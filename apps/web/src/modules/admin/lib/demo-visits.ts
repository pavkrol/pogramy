import { t } from "@lingui/core/macro";

import type { DemoEvent } from "@/api/admin/queries";
import { toWarsawTime } from "@/shared/lib/dates";
import { intlLocale } from "@/shared/lib/locale";
import { toLocalTime } from "@/shared/lib/time";

const MINUTE_MS = 60 * 1000;

// ADM-10: mutations of the player's app; admin ones keep their field name (the demo account is no admin).
const ACTION_LABELS: Partial<Record<string, string>> = {
  get completeOnboarding() {
    return t`Zakończenie onboardingu`;
  },
  get updateProfile() {
    return t`Zmiana profilu`;
  },
  get deleteAccount() {
    return t`Usunięcie konta`;
  },
  get registerPushDevice() {
    return t`Włączenie powiadomień push`;
  },
  get unregisterPushDevice() {
    return t`Wyłączenie powiadomień push`;
  },
  get setNotificationEnabled() {
    return t`Zmiana ustawień powiadomień`;
  },
  get markNotificationsRead() {
    return t`Odczytanie powiadomień`;
  },
  get setMyClubs() {
    return t`Zmiana klubów`;
  },
  get suggestClub() {
    return t`Propozycja klubu`;
  },
  get saveRecurringWindows() {
    return t`Zapisanie stałej dostępności`;
  },
  get deleteRecurringWindows() {
    return t`Usunięcie stałej dostępności`;
  },
  get saveOneOffWindow() {
    return t`Zapisanie jednorazowej dostępności`;
  },
  get deleteOneOffWindow() {
    return t`Usunięcie jednorazowej dostępności`;
  },
  get pauseAvailability() {
    return t`Wstrzymanie dostępności`;
  },
  get resumeAvailability() {
    return t`Wznowienie dostępności`;
  },
  get sendInvitation() {
    return t`Wysłanie zaproszenia`;
  },
  get acceptInvitation() {
    return t`Akceptacja zaproszenia`;
  },
  get declineInvitation() {
    return t`Odrzucenie zaproszenia`;
  },
  get markInvitationsSeen() {
    return t`Przejrzenie zaproszeń`;
  },
  get cancelInvitation() {
    return t`Odwołanie zaproszenia`;
  },
  get rescheduleInvitation() {
    return t`Zmiana terminu gry`;
  },
  get completeTeam() {
    return t`Skompletowanie składu`;
  },
  get sendMessage() {
    return t`Wysłanie wiadomości`;
  },
  get markConversationRead() {
    return t`Odczytanie rozmowy`;
  },
  get rateInvitee() {
    return t`Ocena po grze`;
  },
  get rateInviter() {
    return t`Ocena po grze`;
  },
  get disputeNoShow() {
    return t`Spór o nieobecność`;
  },
  get closeAbsence() {
    return t`Zamknięcie nieobecności`;
  },
  get sendFriendRequest() {
    return t`Zaproszenie do znajomych`;
  },
  get respondToFriendRequest() {
    return t`Odpowiedź na zaproszenie do znajomych`;
  },
  get cancelFriendRequest() {
    return t`Wycofanie zaproszenia do znajomych`;
  },
  get setLocale() {
    return t`Zmiana języka`;
  },
  get removeFriend() {
    return t`Usunięcie znajomego`;
  },
  get follow() {
    return t`Obserwowanie gracza`;
  },
  get unfollow() {
    return t`Koniec obserwowania gracza`;
  },
  get regenerateReferralLink() {
    return t`Nowy link z zaproszeniem`;
  },
  get acceptReferralAsFriend() {
    return t`Przyjęcie linku z zaproszeniem`;
  },
  get block() {
    return t`Zablokowanie gracza`;
  },
  get unblock() {
    return t`Odblokowanie gracza`;
  },
  get reportPlayer() {
    return t`Zgłoszenie gracza`;
  },
  get removeProfilePhoto() {
    return t`Usunięcie zdjęcia`;
  },
};

const REJECTION_LABELS: Partial<Record<string, string>> = {
  get UNAUTHENTICATED() {
    return t`brak sesji`;
  },
  get FORBIDDEN() {
    return t`brak uprawnień`;
  },
  get NOT_FOUND() {
    return t`nie znaleziono`;
  },
  get VALIDATION_FAILED() {
    return t`błędne dane`;
  },
  get ONBOARDING_REQUIRED() {
    return t`brak onboardingu`;
  },
  get BLOCKED() {
    return t`gracz zablokowany`;
  },
  get SLOT_IN_PAST() {
    return t`termin minął`;
  },
  get DUPLICATE_INVITATION() {
    return t`zaproszenie już wysłane`;
  },
  get REINVITE_NOT_ALLOWED() {
    return t`ponowne zaproszenie niedozwolone`;
  },
  get SLOT_TAKEN() {
    return t`termin zajęty`;
  },
  get WAITING_FOR_REPLY() {
    return t`czeka na odpowiedź`;
  },
  get TOO_MANY_PENDING_INVITATIONS() {
    return t`za dużo zaproszeń`;
  },
  get RATE_LIMITED() {
    return t`limit działań`;
  },
  get TOO_MANY_REQUESTS() {
    return t`za dużo żądań`;
  },
  get INVALID_STATE() {
    return t`nieaktualny stan`;
  },
  get ALREADY_ADMIN() {
    return t`już jest adminem`;
  },
  get DUPLICATE_CLUB() {
    return t`klub już istnieje`;
  },
  get NO_ACCEPTED_INVITATION() {
    return t`brak umówionej gry`;
  },
  get REFERRAL_INVALID() {
    return t`nieważny link`;
  },
};

export const describeDemoEvent = ({ kind, operation }: Pick<DemoEvent, "kind" | "operation">) => {
  if (kind === "SIGN_IN" || !operation) {
    return t`Wejście na konto demo`;
  }
  return ACTION_LABELS[operation] ?? operation;
};

// Codes outside ErrorCode (e.g. INTERNAL_SERVER_ERROR) are shown as they are.
export const describeRejection = (errorCode: string) => REJECTION_LABELS[errorCode] ?? errorCode;

// "12 min" from the sign-in to the last action; "—" for a visit with a single event.
export const formatVisitLength = (startedAt: string, lastEventAt: string) => {
  const elapsed = new Date(lastEventAt).getTime() - new Date(startedAt).getTime();
  if (elapsed <= 0) {
    return "—";
  }
  const minutes = Math.max(1, Math.round(elapsed / MINUTE_MS));
  return t`${minutes} min`;
};

export const formatClockTime = (instant: string) => toLocalTime(toWarsawTime(instant).minute);

// "Wizyta 15 grudnia 2026, 14:02", in Warsaw time.
export const formatVisitTitle = (startedAt: string) => {
  const day = new Intl.DateTimeFormat(intlLocale(), {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Warsaw",
  }).format(new Date(startedAt));
  const time = formatClockTime(startedAt);
  return t`Wizyta ${day}, ${time}`;
};
