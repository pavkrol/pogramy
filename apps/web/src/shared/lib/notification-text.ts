import { t } from "@lingui/core/macro";

import { formatShortDay, toWarsawTime } from "@/shared/lib/dates";
import { formatRange } from "@/shared/lib/time";

export type NotificationEvent =
  | "INVITATION_RECEIVED"
  | "INVITATION_ACCEPTED"
  | "INVITATION_DECLINED"
  | "INVITATION_WITHDRAWN"
  | "GAME_CANCELLED"
  | "GAME_REMINDER"
  | "RATING_REQUEST"
  | "MARKED_ABSENT"
  | "REPORT_RESOLVED"
  | "NEW_MESSAGE"
  | "FRIEND_REQUEST_RECEIVED"
  | "FRIEND_REQUEST_ACCEPTED";

interface NotificationSubject {
  player?: { displayName: string } | null;
  invitation?: { slotStart: string; slotEnd: string; club: { name: string } } | null;
  reportedAt?: string | null;
}

// D-096: the event as a fact; names are never inflected and no form depends on gender.
export const NOTIFICATION_TITLES: Record<NotificationEvent, string> = {
  get INVITATION_RECEIVED() {
    return t`Zaproszenie do gry`;
  },
  get INVITATION_ACCEPTED() {
    return t`Zaproszenie przyjęte`;
  },
  get INVITATION_DECLINED() {
    return t`Zaproszenie odrzucone`;
  },
  get INVITATION_WITHDRAWN() {
    return t`Zaproszenie odwołane`;
  },
  get GAME_CANCELLED() {
    return t`Gra odwołana`;
  },
  get GAME_REMINDER() {
    return t`Gra za 2 godziny`;
  },
  get RATING_REQUEST() {
    return t`Oceń grę`;
  },
  get MARKED_ABSENT() {
    return t`Nieobecność na meczu`;
  },
  get REPORT_RESOLVED() {
    return t`Zgłoszenie rozpatrzone`;
  },
  get NEW_MESSAGE() {
    return t`Nowa wiadomość`;
  },
  get FRIEND_REQUEST_RECEIVED() {
    return t`Zaproszenie do znajomych`;
  },
  get FRIEND_REQUEST_ACCEPTED() {
    return t`Zaproszenie do znajomych przyjęte`;
  },
};

// "17.11", in Warsaw time.
const dayAndMonth = (instant: string) => {
  const [, month, day] = toWarsawTime(instant).date.split("-");
  return `${Number(day)}.${month}`;
};

// "Kuba · wt 17.11, 19:00–20:30 · Kortownia", or the report's day.
export const notificationDetails = ({ player, invitation, reportedAt }: NotificationSubject) => {
  if (reportedAt) {
    return t`Zgłoszenie z ${dayAndMonth(reportedAt)}`;
  }
  if (!invitation) {
    return player?.displayName ?? "";
  }
  const start = toWarsawTime(invitation.slotStart);
  const end = toWarsawTime(invitation.slotEnd);
  return [
    player?.displayName,
    `${formatShortDay(start.date).toLowerCase()}, ${formatRange(start.minute, end.minute)}`,
    invitation.club.name,
  ]
    .filter(Boolean)
    .join(" · ");
};

// Where the thing to act on lives; a resolved report has no screen of its own.
export const notificationTarget = (event: NotificationEvent) => {
  if (event === "INVITATION_RECEIVED") {
    return "/invitations" as const;
  }
  if (event === "FRIEND_REQUEST_RECEIVED" || event === "FRIEND_REQUEST_ACCEPTED") {
    return "/friends" as const;
  }
  return event === "REPORT_RESOLVED" ? undefined : ("/" as const);
};
