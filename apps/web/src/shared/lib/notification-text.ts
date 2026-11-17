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
  INVITATION_RECEIVED: "Zaproszenie do gry",
  INVITATION_ACCEPTED: "Zaproszenie przyjęte",
  INVITATION_DECLINED: "Zaproszenie odrzucone",
  INVITATION_WITHDRAWN: "Zaproszenie odwołane",
  GAME_CANCELLED: "Gra odwołana",
  GAME_REMINDER: "Gra za 2 godziny",
  RATING_REQUEST: "Oceń grę",
  MARKED_ABSENT: "Nieobecność na meczu",
  REPORT_RESOLVED: "Zgłoszenie rozpatrzone",
  NEW_MESSAGE: "Nowa wiadomość",
  FRIEND_REQUEST_RECEIVED: "Zaproszenie do znajomych",
  FRIEND_REQUEST_ACCEPTED: "Zaproszenie do znajomych przyjęte",
};

// "17.11", in Warsaw time.
const dayAndMonth = (instant: string) => {
  const [, month, day] = toWarsawTime(instant).date.split("-");
  return `${Number(day)}.${month}`;
};

// "Kuba · wt 17.11, 19:00–20:30 · Kortownia", or the report's day.
export const notificationDetails = ({ player, invitation, reportedAt }: NotificationSubject) => {
  if (reportedAt) {
    return `Zgłoszenie z ${dayAndMonth(reportedAt)}`;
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
