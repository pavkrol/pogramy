import { t } from "@lingui/core/macro";

import type { Availability } from "@/api/availability/queries";
import { groupByHours } from "@/shared/lib/recurring";
import { toMinutes } from "@/shared/lib/time";

export interface RecurringGroup {
  ids: string[];
  weekdays: number[];
  start: number;
  end: number;
}

export interface OneOffWindowItem {
  id: string;
  date: string;
  start: number;
  end: number;
}

// D-068: one term per group of days with identical hours, keeping the windows' ids for edits.
export const groupRecurring = (windows: Availability["recurringWindows"]): RecurringGroup[] =>
  groupByHours(windows).map(({ windows: grouped, weekdays, start, end }) => ({
    ids: grouped.map((window) => window.id),
    weekdays,
    start,
    end,
  }));

export const oneOffWindowItems = (windows: Availability["oneOffWindows"]): OneOffWindowItem[] =>
  windows.map((window) => ({
    id: window.id,
    date: window.date,
    start: toMinutes(window.start),
    end: toMinutes(window.end),
  }));

// D-068
export const QUICK_STARTS = [
  {
    get title() {
      return t`Wieczory w tygodniu`;
    },
    weekdays: [1, 2, 3, 4, 5],
    start: 18 * 60,
    end: 22 * 60,
    get description() {
      return t`Co tydzień od poniedziałku do piątku.`;
    },
  },
  {
    get title() {
      return t`Weekendowe przedpołudnia`;
    },
    weekdays: [6, 7],
    start: 9 * 60,
    end: 13 * 60,
    get description() {
      return t`Co tydzień w sobotę i niedzielę.`;
    },
  },
];
