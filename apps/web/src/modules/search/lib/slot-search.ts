import { availablePlayersSchema } from "@pogramy/validation";

import { formatDayWithDate } from "@/shared/lib/dates";
import { formatRange } from "@/shared/lib/time";

import { parsePlayerFilterParams, type PlayerFilterParams } from "./player-filters";

// The slot and the filters, all kept in the URL.
export interface SlotSearchParams extends PlayerFilterParams {
  date?: string;
  start?: number;
  end?: number;
  isWholeDay?: boolean;
}

const minutesOf = (value: unknown) =>
  typeof value === "number" && Number.isInteger(value) ? value : undefined;

// The API validates the slot again; this only drops values that cannot be search params.
export const parseSlotSearchParams = (search: Record<string, unknown>): SlotSearchParams => ({
  date:
    typeof search.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(search.date)
      ? search.date
      : undefined,
  start: minutesOf(search.start),
  end: minutesOf(search.end),
  isWholeDay: search.isWholeDay === true ? true : undefined,
  ...parsePlayerFilterParams(search),
});

// "wtorek 20.10, 19:00–20:00", or "wtorek 20.10, cały dzień" without hours.
export const slotLabel = (date: string, start?: number, end?: number) =>
  `${formatDayWithDate(date)}, ${
    start !== undefined && end !== undefined ? formatRange(start, end) : "cały dzień"
  }`;

interface SlotInput {
  date?: string;
  start?: number;
  end?: number;
  isWholeDay?: boolean;
}

// Without the whole-day switch both hours are required, although the API reads no hours as the whole day.
export const checkSlot = ({ date, start, end, isWholeDay }: SlotInput) => {
  const hours = isWholeDay ? {} : { start, end };
  const result = availablePlayersSchema.safeParse({ date, ...hours });
  if (!result.success) {
    return { error: result.error.issues[0]?.message };
  }
  if (!isWholeDay && (start === undefined || end === undefined)) {
    return { error: "Wybierz godzinę" };
  }
  return { slot: { date: result.data.date, ...hours } };
};
