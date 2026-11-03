import { z } from "zod";

import { MAX_CLUBS } from "./profile.js";

// D-068: availability windows in local time (Europe/Warsaw), as minutes from midnight.
export const WINDOW_STEP_MINUTES = 30;
export const WINDOW_MIN_MINUTES = 60;
export const DAY_FIRST_MINUTE = 6 * 60;
export const DAY_LAST_MINUTE = 24 * 60;
export const ONE_OFF_MAX_DAYS_AHEAD = 365;

const minuteSchema = z
  .number("Wybierz godzinę")
  .int()
  .multipleOf(WINDOW_STEP_MINUTES, "Wybierz pełną godzinę albo wpół do")
  .min(DAY_FIRST_MINUTE, "Najwcześniej 6:00")
  .max(DAY_LAST_MINUTE, "Najpóźniej 24:00");

const windowTimes = { start: minuteSchema, end: minuteSchema };

const longEnough = (window: { start: number; end: number }) =>
  window.end - window.start >= WINDOW_MIN_MINUTES;
const isSet = (minute: number | null | undefined): minute is number =>
  minute !== null && minute !== undefined;

const LONG_ENOUGH = { message: "Termin musi trwać co najmniej godzinę", path: ["end"] };

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

export const warsawDate = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw" }).format(now);

const addDays = (date: string, days: number) => {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return isoDate(day);
};

export const saveRecurringWindowsSchema = z
  .object({
    weekdays: z
      .array(z.number().int().min(1).max(7))
      .min(1, "Wybierz co najmniej jeden dzień")
      .max(7)
      .refine((days) => new Set(days).size === days.length, "Dzień powtarza się na liście"),
    ...windowTimes,
    replaceWindowIds: z.array(z.uuid()).max(7).nullish(),
  })
  .refine(longEnough, LONG_ENOUGH);

// D-068: a one-off window is today or later, within a year.
const upcomingDate = z
  .string("Wybierz dzień")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Wybierz dzień")
  .refine((date) => date >= warsawDate(), "Ten dzień już minął")
  .refine(
    (date) => date <= addDays(warsawDate(), ONE_OFF_MAX_DAYS_AHEAD),
    "Najwyżej rok do przodu",
  );

export const saveOneOffWindowSchema = z
  .object({
    date: upcomingDate,
    ...windowTimes,
    replaceWindowId: z.uuid().nullish(),
  })
  .refine(longEnough, LONG_ENOUGH);

// GAME-03, D-076: a game invitation is for a specific slot with the one-off window rules, at any active club.
export const sendInvitationSchema = z
  .object({
    inviteeId: z.uuid(),
    clubId: z.uuid("Wybierz klub"),
    date: upcomingDate,
    ...windowTimes,
  })
  .refine(longEnough, LONG_ENOUGH);

const localDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Wybierz dzień");

// GAME-04, D-078: the viewer's invitations, optionally one direction, some statuses, a range of days.
export const invitationsFilterSchema = z.object({
  box: z.enum(["RECEIVED", "SENT"]).nullish(),
  status: z
    .array(z.enum(["PENDING", "ACCEPTED", "DECLINED", "CANCELLED", "EXPIRED"]))
    .max(5)
    .nullish(),
  from: localDay.nullish(),
  to: localDay.nullish(),
});

export const FREE_TOGETHER_MAX_DAYS = 62;

// D-085: the timeline asks for the viewer's free time and how many others share it, from today on.
export const freeTogetherSchema = z
  .object({ from: localDay, to: localDay })
  .refine(({ from }) => from >= warsawDate(), { message: "Ten dzień już minął", path: ["from"] })
  .refine(({ from, to }) => to >= from && to <= addDays(from, FREE_TOGETHER_MAX_DAYS), {
    message: "Za długi zakres dni",
    path: ["to"],
  });

export const MAX_CANCELLATION_MESSAGE = 200;

// GAME-06, D-079: an optional message for the other party.
export const cancelInvitationSchema = z.object({
  id: z.uuid(),
  message: z
    .string()
    .trim()
    .max(
      MAX_CANCELLATION_MESSAGE,
      `Wiadomość może mieć najwyżej ${MAX_CANCELLATION_MESSAGE} znaków`,
    )
    .nullish(),
});

// GAME-02, D-073: no clubs = all of the viewer's clubs.
export const clubPlayersSchema = z.object({
  clubIds: z.array(z.uuid()).min(1, "Wybierz co najmniej jeden klub").max(MAX_CLUBS).nullish(),
});

// GAME-01, D-071: one-off window rules; no hours = whole day, no clubs = all of the viewer's clubs.
export const availablePlayersSchema = z
  .object({
    date: upcomingDate,
    start: minuteSchema.nullish(),
    end: minuteSchema.nullish(),
    clubIds: z.array(z.uuid()).min(1, "Wybierz co najmniej jeden klub").max(MAX_CLUBS).nullish(),
  })
  .refine((slot) => !(isSet(slot.start) && !isSet(slot.end)), {
    message: "Wybierz godzinę",
    path: ["end"],
  })
  .refine((slot) => !(isSet(slot.end) && !isSet(slot.start)), {
    message: "Wybierz godzinę",
    path: ["start"],
  })
  .refine(
    ({ start, end }) => !isSet(start) || !isSet(end) || longEnough({ start, end }),
    LONG_ENOUGH,
  );

export const windowIdsSchema = z.array(z.uuid()).min(1).max(7);

export type SaveRecurringWindowsInput = z.infer<typeof saveRecurringWindowsSchema>;
export type SaveOneOffWindowInput = z.infer<typeof saveOneOffWindowSchema>;
export type AvailablePlayersInput = z.infer<typeof availablePlayersSchema>;
export type ClubPlayersInput = z.infer<typeof clubPlayersSchema>;
export type SendInvitationInput = z.infer<typeof sendInvitationSchema>;
export type InvitationsFilter = z.infer<typeof invitationsFilterSchema>;
export type CancelInvitationInput = z.infer<typeof cancelInvitationSchema>;
export type FreeTogetherInput = z.infer<typeof freeTogetherSchema>;
