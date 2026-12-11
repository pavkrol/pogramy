import { Trans } from "@lingui/react/macro";
import { ONE_OFF_MAX_DAYS_AHEAD, warsawDate } from "@pogramy/validation";

import { toIsoDate, toLocalDate } from "@/shared/lib/dates";
import { Calendar } from "@/shared/ui/calendar";

interface DayFieldProps {
  date?: string;
  onDateChange: (date: string | undefined) => void;
}

// Today up to a year ahead, like a one-off window (D-068).
export const DayField = ({ date, onDateChange }: DayFieldProps) => {
  const first = toLocalDate(warsawDate());
  const last = new Date(first);
  last.setDate(first.getDate() + ONE_OFF_MAX_DAYS_AHEAD);
  const selected = date ? toLocalDate(date) : undefined;

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-body-sm font-bold">
        <Trans>Dzień</Trans>
      </legend>
      <div className="rounded-lg bg-card p-3 shadow-card">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected ?? first}
          startMonth={first}
          endMonth={last}
          disabled={{ before: first, after: last }}
          onSelect={(day) => onDateChange(day ? toIsoDate(day) : undefined)}
        />
      </div>
    </fieldset>
  );
};
