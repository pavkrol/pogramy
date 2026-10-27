import type { Availability } from "@/api/availability/queries";
import { toWarsawTime, warsawToday } from "@/shared/lib/dates";
import { toMinutes } from "@/shared/lib/time";

export const MAX_WEEKS_AHEAD = 8;
export const BAR_FROM = 6 * 60;
export const BAR_TO = 24 * 60;

export interface ScheduleDay {
  date: Date;
  iso: string;
  weekday: number;
  past: boolean;
  today: boolean;
}

export interface Interval {
  start: number;
  end: number;
}

const iso = (date: Date) => date.toISOString().slice(0, 10);

// D-069: weeks run Monday to Sunday; offset 0 is the current week.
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

const dayAndMonth = new Intl.DateTimeFormat("pl-PL", {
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
    ? `${first.getUTCDate()}–${dayAndMonth.format(last)}`
    : `${dayAndMonth.format(first)} – ${dayAndMonth.format(last)}`;
};

export const weekOffsetLabel = (offset: number) => {
  if (offset === 0) {
    return "ten tydzień";
  }
  if (offset === 1) {
    return "przyszły tydzień";
  }
  return `za ${offset} ${offset < 5 ? "tygodnie" : "tygodni"}`;
};

const merge = (intervals: Interval[]) =>
  [...intervals]
    .sort((a, b) => a.start - b.start)
    .reduce<Interval[]>((merged, interval) => {
      const last = merged.at(-1);
      if (last && interval.start <= last.end) {
        last.end = Math.max(last.end, interval.end);
      } else {
        merged.push({ ...interval });
      }
      return merged;
    }, []);

// Recurring windows of the weekday plus one-off windows on the date, as one set of free hours.
export const freeHours = (day: ScheduleDay, availability: Availability) =>
  merge(
    [
      ...availability.recurringWindows.filter((window) => window.weekday === day.weekday),
      ...availability.oneOffWindows.filter((window) => window.date === day.iso),
    ].map((window) => ({ start: toMinutes(window.start), end: toMinutes(window.end) })),
  );

export interface DayWindow extends Interval {
  kind: "weekly" | "once";
}

// The separate windows behind a day's bar, for its details.
export const dayWindows = (day: ScheduleDay, availability: Availability): DayWindow[] =>
  [
    ...availability.recurringWindows
      .filter((window) => window.weekday === day.weekday)
      .map((window) => ({ ...window, kind: "weekly" as const })),
    ...availability.oneOffWindows
      .filter((window) => window.date === day.iso)
      .map((window) => ({ ...window, kind: "once" as const })),
  ]
    .map(({ start, end, kind }) => ({ start: toMinutes(start), end: toMinutes(end), kind }))
    .sort((a, b) => a.start - b.start);

// D-016: an arranged game takes its time out of the free hours.
export const withoutGames = (free: Interval[], games: Interval[]) =>
  games.reduce<Interval[]>(
    (left, game) =>
      left.flatMap((interval) =>
        [
          { start: interval.start, end: Math.min(interval.end, game.start) },
          { start: Math.max(interval.start, game.end), end: interval.end },
        ].filter((part) => part.end > part.start),
      ),
    free,
  );

export interface DayInvitation<T> extends Interval {
  invitation: T;
}

interface SlotOf {
  slotStart: string;
  slotEnd: string;
}

// The invitations whose slot starts on the day, as Warsaw minutes on the bar.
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
    return [{ invitation, start: start.minute, end: end.date === day.iso ? end.minute : BAR_TO }];
  });

interface ScheduleInvitation extends SlotOf {
  id: string;
  status: string;
  reason?: string | null;
  club: { id: string };
  inviter: { id: string };
  invitee: { id: string };
}

// D-079: what the other party cancelled stays in Terminarz, greyed, until the slot starts.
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
