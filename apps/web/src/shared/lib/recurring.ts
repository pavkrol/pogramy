import { toMinutes } from "./time";

export interface WeeklyWindow {
  weekday: number;
  start: string;
  end: string;
}

export interface WeeklyGroup<T extends WeeklyWindow> {
  windows: T[];
  weekdays: number[];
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

// D-068: the API keeps one window per weekday; screens show days with identical hours as one term.
export const groupByHours = <T extends WeeklyWindow>(windows: T[]): WeeklyGroup<T>[] => {
  const groups = new Map<string, WeeklyGroup<T>>();
  for (const window of windows) {
    const start = toMinutes(window.start);
    const end = toMinutes(window.end);
    const key = `${start}-${end}`;
    const group = groups.get(key) ?? { windows: [], weekdays: [], start, end };
    group.windows.push(window);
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
