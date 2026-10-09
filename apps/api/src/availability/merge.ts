export interface Interval {
  start: number;
  end: number;
}

// D-068: the new window swallows every window on the same day it overlaps or touches.
export const absorb = <T extends Interval>(existing: T[], added: Interval) => {
  const absorbed = existing.filter(
    (window) => window.start <= added.end && window.end >= added.start,
  );
  return {
    absorbed,
    merged: {
      start: Math.min(added.start, ...absorbed.map((window) => window.start)),
      end: Math.max(added.end, ...absorbed.map((window) => window.end)),
    },
  };
};
