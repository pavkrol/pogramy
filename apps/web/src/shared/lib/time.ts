import { DAY_FIRST_MINUTE, DAY_LAST_MINUTE, WINDOW_STEP_MINUTES } from "@pogramy/validation";

// The API speaks "HH:mm" (LocalTime); forms and bars work in minutes from midnight.
export const toMinutes = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

export const toLocalTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

// "9:00", as people write it.
export const formatTime = (minutes: number) =>
  `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

export const formatRange = (start: number, end: number) =>
  `${formatTime(start)}–${formatTime(end)}`;

export const TIME_OPTIONS = Array.from(
  { length: (DAY_LAST_MINUTE - DAY_FIRST_MINUTE) / WINDOW_STEP_MINUTES + 1 },
  (_, index) => DAY_FIRST_MINUTE + index * WINDOW_STEP_MINUTES,
);

export interface Interval {
  start: number;
  end: number;
}

// One scale for a list of bars: from the earliest to the latest minute, in full hours.
export const scaleFor = (intervals: Interval[]): Interval => ({
  start: Math.floor(Math.min(...intervals.map((interval) => interval.start)) / 60) * 60,
  end: Math.ceil(Math.max(...intervals.map((interval) => interval.end)) / 60) * 60,
});
