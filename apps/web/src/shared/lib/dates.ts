import { warsawDate } from "@pogramy/validation";

// Monday first, as in every calendar and day row of the app.
export const SHORT_WEEKDAYS = ["pn", "wt", "śr", "cz", "pt", "sb", "nd"];

export interface CalendarDay {
  date: Date;
  weekday: string;
  day: number;
}

// Midnight UTC of today's date in Warsaw: a calendar day, independent of the device time zone.
export const warsawToday = (now = new Date()) => new Date(`${warsawDate(now)}T00:00:00Z`);

export const nextDays = (count: number, from = warsawToday()): CalendarDay[] =>
  Array.from({ length: count }, (_, offset) => {
    const date = new Date(from);
    date.setUTCDate(from.getUTCDate() + offset);
    return {
      date,
      weekday: SHORT_WEEKDAYS[(date.getUTCDay() + 6) % 7] ?? "",
      day: date.getUTCDate(),
    };
  });

const longWeekday = new Intl.DateTimeFormat("pl-PL", { weekday: "long", timeZone: "UTC" });

// "niedziela 27.09", from "YYYY-MM-DD".
export const formatDayWithDate = (isoDate: string) => {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return `${longWeekday.format(date)} ${date.getUTCDate()}.${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
};

// The calendar works with local dates; forms and the API with "YYYY-MM-DD".
export const toLocalDate = (date: string) => {
  const [year = 1970, month = 1, day = 1] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
};

export const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
