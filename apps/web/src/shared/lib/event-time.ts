import { t } from "@lingui/core/macro";

import { toWarsawTime } from "@/shared/lib/dates";
import { toLocalTime } from "@/shared/lib/time";

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

// "2026-11-02 22:01", in Warsaw time.
export const formatDateTime = (instant: string) => {
  const { date, minute } = toWarsawTime(instant);
  return `${date} ${toLocalTime(minute)}`;
};

const dayBefore = (date: string) => {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - 1);
  return day.toISOString().slice(0, 10);
};

// Event timestamps only (D-087): recent ones relative, older ones absolute; never game slots.
export const formatEventTime = (instant: string, now = new Date()) => {
  const elapsed = now.getTime() - new Date(instant).getTime();
  const full = formatDateTime(instant);
  if (elapsed < MINUTE_MS) {
    return { label: t`przed chwilą`, full, isRelative: true };
  }
  if (elapsed < HOUR_MS) {
    const minutes = Math.floor(elapsed / MINUTE_MS);
    return { label: t`${minutes} min temu`, full, isRelative: true };
  }
  const event = toWarsawTime(instant);
  const today = toWarsawTime(now.toISOString()).date;
  if (elapsed < DAY_MS && event.date === today) {
    const hours = Math.floor(elapsed / HOUR_MS);
    return { label: t`${hours} godz. temu`, full, isRelative: true };
  }
  if (event.date === dayBefore(today)) {
    const time = toLocalTime(event.minute);
    return { label: t`wczoraj, ${time}`, full, isRelative: true };
  }
  return { label: full, full, isRelative: false };
};
