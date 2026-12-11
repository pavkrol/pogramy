import { t } from "@lingui/core/macro";

import { toWarsawTime, warsawToday } from "@/shared/lib/dates";
import { intlLocale } from "@/shared/lib/locale";

// D-085: the timeline loads weeks as it scrolls, up to eight after the current one.
export const MAX_WEEKS_AHEAD = 8;
const END_OF_DAY = 24 * 60;

export interface ScheduleDay {
  date: Date;
  iso: string;
  weekday: number;
  past: boolean;
  today: boolean;
}

interface Interval {
  start: number;
  end: number;
}

const iso = (date: Date) => date.toISOString().slice(0, 10);

// D-085: weeks run Monday to Sunday; offset 0 is the current week.
export const weekDays = (offset: number, today = warsawToday()): ScheduleDay[] => {
  const monday = new Date(today);
  monday.setUTCDate(today.getUTCDate() - ((today.getUTCDay() + 6) % 7) + offset * 7);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setUTCDate(monday.getUTCDate() + index);
    return {
      date,
      iso: iso(date),
      weekday: index + 1,
      past: date < today,
      today: iso(date) === iso(today),
    };
  });
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// Which week of the timeline a day ("YYYY-MM-DD") falls in; 0 is the current one.
export const weekOffsetOf = (isoDate: string, today = warsawToday()) => {
  const monday = weekDays(0, today)[0]?.date ?? today;
  return Math.floor((new Date(`${isoDate}T00:00:00Z`).getTime() - monday.getTime()) / WEEK_MS);
};

const dayAndMonth = () =>
  new Intl.DateTimeFormat(intlLocale(), {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

// "5–11 października", or "28 września – 4 października" across months.
export const weekRange = (days: ScheduleDay[]) => {
  const first = days.at(0)?.date;
  const last = days.at(-1)?.date;
  if (!first || !last) {
    return "";
  }
  return first.getUTCMonth() === last.getUTCMonth()
    ? `${first.getUTCDate()}–${dayAndMonth().format(last)}`
    : `${dayAndMonth().format(first)} – ${dayAndMonth().format(last)}`;
};

// D-085: the next weeks after these two are named by their dates only.
export const weekHeading = (offset: number, days: ScheduleDay[]) => {
  const range = weekRange(days);
  if (offset === 0) {
    return { title: t`Ten tydzień`, range };
  }
  if (offset === 1) {
    return { title: t`Przyszły tydzień`, range };
  }
  return { title: range, range: null };
};

export interface DayInvitation<T> extends Interval {
  invitation: T;
}

interface SlotOf {
  slotStart: string;
  slotEnd: string;
}

// The invitations whose slot starts on the day, as Warsaw minutes.
export const invitationsOnDay = <T extends SlotOf>(
  day: ScheduleDay,
  invitations: T[],
): DayInvitation<T>[] =>
  invitations.flatMap((invitation) => {
    const start = toWarsawTime(invitation.slotStart);
    if (start.date !== day.iso) {
      return [];
    }
    const end = toWarsawTime(invitation.slotEnd);
    return [
      { invitation, start: start.minute, end: end.date === day.iso ? end.minute : END_OF_DAY },
    ];
  });

interface ScheduleInvitation extends SlotOf {
  id: string;
  status: string;
  reason?: string | null;
  club: { id: string };
  inviter: { id: string };
  invitee: { id: string };
}

// D-079: what the other party cancelled stays on the timeline, greyed, until the slot starts.
export const closedByOtherParty = <T extends ScheduleInvitation>(
  invitations: T[],
  viewerId: string,
  now = new Date(),
) =>
  invitations.filter(
    (invitation) =>
      invitation.status === "CANCELLED" &&
      new Date(invitation.slotStart) > now &&
      ((invitation.reason === "BY_INVITEE" && invitation.inviter.id === viewerId) ||
        ((invitation.reason === "BY_INVITER" || invitation.reason === "SLOT_FILLED") &&
          invitation.invitee.id === viewerId)),
  );

// Nothing on the week's timeline: no game, no invitation to answer, no closed game, no free time.
export const isWeekEmpty = (
  invitations: ScheduleInvitation[],
  freeTimeCount: number,
  viewerId: string,
  now = new Date(),
) =>
  freeTimeCount === 0 &&
  closedByOtherParty(invitations, viewerId, now).length === 0 &&
  invitations.every(
    (invitation) =>
      invitation.status !== "ACCEPTED" &&
      !(invitation.status === "PENDING" && invitation.invitee.id === viewerId),
  );

const slotKey = (invitation: ScheduleInvitation) =>
  `${invitation.club.id} ${invitation.slotStart} ${invitation.slotEnd}`;

// GAME-07, D-040: the viewer's pending invitations for the slot of their last game there.
export const teamCompleteOffers = (invitations: ScheduleInvitation[], viewerId: string) => {
  const sent = invitations.filter((invitation) => invitation.inviter.id === viewerId);
  const waiting = new Map<string, number>();
  const lastGame = new Map<string, string>();
  for (const invitation of sent) {
    const key = slotKey(invitation);
    if (invitation.status === "PENDING") {
      waiting.set(key, (waiting.get(key) ?? 0) + 1);
    }
    if (invitation.status === "ACCEPTED") {
      lastGame.set(key, invitation.id);
    }
  }
  const offers = new Map<string, number>();
  for (const [key, gameId] of lastGame) {
    const count = waiting.get(key);
    if (count) {
      offers.set(gameId, count);
    }
  }
  return offers;
};
