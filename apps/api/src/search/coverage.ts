import type { Interval } from "../availability/merge.js";

// Recurring and one-off windows of one day count together, so 18–20 + 20–22 is 18–22.
export const mergeIntervals = (windows: Interval[]): Interval[] => {
  const sorted = [...windows].sort((a, b) => a.start - b.start);
  const merged: Interval[] = [];
  for (const window of sorted) {
    const last = merged.at(-1);
    if (last && window.start <= last.end) {
      last.end = Math.max(last.end, window.end);
    } else {
      merged.push({ ...window });
    }
  }
  return merged;
};

export const coveringInterval = (windows: Interval[], slot: Interval): Interval | undefined =>
  mergeIntervals(windows).find(
    (interval) => interval.start <= slot.start && interval.end >= slot.end,
  );

// Free time left after taking out arranged games (D-016).
export const subtractIntervals = (free: Interval[], busy: Interval[]): Interval[] =>
  busy.reduce<Interval[]>(
    (left, taken) =>
      left.flatMap((interval) =>
        [
          { start: interval.start, end: Math.min(interval.end, taken.start) },
          { start: Math.max(interval.start, taken.end), end: interval.end },
        ].filter((part) => part.end > part.start),
      ),
    free,
  );
