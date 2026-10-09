import type { AvailabilityFieldsFragment } from "@pogramy/graphql-client";

import { toMinutes } from "@/shared/availability/time";

export type Availability = AvailabilityFieldsFragment;

export interface RecurringGroup {
  ids: string[];
  weekdays: number[];
  start: number;
  end: number;
}

export interface OneOffTerm {
  id: string;
  date: string;
  start: number;
  end: number;
}

const PLURAL_WEEKDAYS = [
  "poniedziałki",
  "wtorki",
  "środy",
  "czwartki",
  "piątki",
  "soboty",
  "niedziele",
];
export const SHORT_WEEKDAYS = ["pn", "wt", "śr", "cz", "pt", "sb", "nd"];

// D-068: the API keeps one window per weekday; the screen shows days with identical hours as one term.
export const groupRecurring = (windows: Availability["recurringWindows"]): RecurringGroup[] => {
  const groups = new Map<string, RecurringGroup>();
  for (const window of windows) {
    const start = toMinutes(window.start);
    const end = toMinutes(window.end);
    const key = `${start}-${end}`;
    const group = groups.get(key) ?? { ids: [], weekdays: [], start, end };
    group.ids.push(window.id);
    group.weekdays.push(window.weekday);
    groups.set(key, group);
  }
  return [...groups.values()].sort(
    (a, b) => Math.min(...a.weekdays) - Math.min(...b.weekdays) || a.start - b.start,
  );
};

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const sameDays = (weekdays: number[], expected: number[]) =>
  weekdays.length === expected.length && expected.every((day) => weekdays.includes(day));

export const weekdaysLabel = (weekdays: number[]) => {
  if (weekdays.length === 7) {
    return "Codziennie";
  }
  if (sameDays(weekdays, [1, 2, 3, 4, 5])) {
    return "Od poniedziałku do piątku";
  }
  if (sameDays(weekdays, [6, 7])) {
    return "Weekendy";
  }
  const names = [...weekdays].sort((a, b) => a - b).map((day) => PLURAL_WEEKDAYS[day - 1] ?? "");
  const last = names.pop() ?? "";
  return capitalise(names.length > 0 ? `${names.join(", ")} i ${last}` : last);
};

const longWeekday = new Intl.DateTimeFormat("pl-PL", { weekday: "long", timeZone: "UTC" });

// "sobota 17.10"
export const formatOneOffDate = (date: string) => {
  const day = new Date(`${date}T00:00:00Z`);
  return `${longWeekday.format(day)} ${day.getUTCDate()}.${String(day.getUTCMonth() + 1).padStart(2, "0")}`;
};

export const oneOffTerms = (windows: Availability["oneOffWindows"]): OneOffTerm[] =>
  windows.map((window) => ({
    id: window.id,
    date: window.date,
    start: toMinutes(window.start),
    end: toMinutes(window.end),
  }));

// D-068
export const QUICK_STARTS = [
  {
    title: "Wieczory w tygodniu",
    weekdays: [1, 2, 3, 4, 5],
    start: 18 * 60,
    end: 22 * 60,
    description: "Co tydzień od poniedziałku do piątku.",
  },
  {
    title: "Weekendowe przedpołudnia",
    weekdays: [6, 7],
    start: 9 * 60,
    end: 13 * 60,
    description: "Co tydzień w sobotę i niedzielę.",
  },
];
