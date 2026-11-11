import { availablePlayersSchema } from "@pogramy/validation";

import { parsePlayerFilterParams, type PlayerFilterParams } from "./player-filters";

// The slot and the filters, all kept in the URL; a day without hours is the whole day (D-095).
export interface SlotSearchParams extends PlayerFilterParams {
  date?: string;
  start?: number;
  end?: number;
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
  ...parsePlayerFilterParams(search),
});

interface SlotInput {
  date?: string;
  start?: number;
  end?: number;
}

// D-095: hours count once both are chosen; until then the search is for the whole day.
export const checkSlot = ({ date, start, end }: SlotInput) => {
  const hours = start !== undefined && end !== undefined ? { start, end } : {};
  const result = availablePlayersSchema.safeParse({ date, ...hours });
  if (!result.success) {
    return { error: result.error.issues[0]?.message };
  }
  return { slot: { date: result.data.date, ...hours } };
};

// „Wybrane godziny” stays chosen while either hour is set.
export const hasHours = ({ start, end }: SlotInput) => start !== undefined || end !== undefined;
