import type { Interval } from "../availability/merge.js";

// Recurring and one-off windows of one day count together, so 18–20 + 20–22 covers 19–21.
export const coveringInterval = (windows: Interval[], slot: Interval): Interval | undefined => {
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
  return merged.find((interval) => interval.start <= slot.start && interval.end >= slot.end);
};
