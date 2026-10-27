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

const WARSAW_PARTS = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Warsaw",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// An instant from the API as the Warsaw day ("YYYY-MM-DD") and minutes from midnight.
export const toWarsawTime = (instant: string) => {
  const parts = Object.fromEntries(
    WARSAW_PARTS.formatToParts(new Date(instant)).map((part) => [part.type, part.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minute: Number(parts.hour) * 60 + Number(parts.minute),
  };
};

// "Wt 27.10", from "YYYY-MM-DD".
export const formatShortDay = (isoDate: string) => {
  const date = new Date(`${isoDate}T00:00:00Z`);
  const weekday = SHORT_WEEKDAYS[(date.getUTCDay() + 6) % 7] ?? "";
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${date.getUTCDate()}.${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
};
