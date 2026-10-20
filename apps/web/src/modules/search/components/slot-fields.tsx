import { ONE_OFF_MAX_DAYS_AHEAD, warsawDate } from "@pogramy/validation";

import { TimeSelect } from "@/shared/components/time-select";
import { toIsoDate, toLocalDate } from "@/shared/lib/dates";
import { Calendar } from "@/shared/ui/calendar";
import { FieldError } from "@/shared/ui/field";
import { Switch } from "@/shared/ui/switch";

export interface SlotDraft {
  date?: string;
  start?: number;
  end?: number;
  isWholeDay?: boolean;
}

interface SlotFieldsProps {
  slot: SlotDraft;
  onSlotChange: (slot: SlotDraft) => void;
  error?: string;
}

export const SlotFields = ({ slot, onSlotChange, error }: SlotFieldsProps) => {
  const first = toLocalDate(warsawDate());
  const last = new Date(first);
  last.setDate(first.getDate() + ONE_OFF_MAX_DAYS_AHEAD);
  const selected = slot.date ? toLocalDate(slot.date) : undefined;

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-body-sm font-bold">Dzień</legend>
        <div className="rounded-lg bg-card p-3 shadow-card">
          <Calendar
            mode="single"
            selected={selected}
            defaultMonth={selected ?? first}
            startMonth={first}
            endMonth={last}
            disabled={{ before: first, after: last }}
            onSelect={(date) => onSlotChange({ ...slot, date: date ? toIsoDate(date) : undefined })}
          />
        </div>
      </fieldset>
      <div className="flex flex-col gap-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <TimeSelect
            name="start"
            value={slot.start}
            disabled={slot.isWholeDay}
            onChange={(start) => onSlotChange({ ...slot, start })}
          />
          <TimeSelect
            name="end"
            value={slot.end}
            disabled={slot.isWholeDay}
            onChange={(end) => onSlotChange({ ...slot, end })}
          />
        </div>
        <label className="flex min-h-control-md items-center gap-2.5 self-start text-body-sm font-bold">
          <Switch
            checked={slot.isWholeDay ?? false}
            onCheckedChange={(isWholeDay) =>
              onSlotChange({ ...slot, isWholeDay: isWholeDay || undefined })
            }
          />
          <span>Cały dzień</span>
        </label>
      </div>
      <FieldError errors={[error ? { message: error } : undefined]} />
    </div>
  );
};
