import { DayField } from "@/shared/components/day-field";
import { TimeSelect } from "@/shared/components/time-select";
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

export const SlotFields = ({ slot, onSlotChange, error }: SlotFieldsProps) => (
  <div className="flex flex-col gap-4">
    <DayField date={slot.date} onDateChange={(date) => onSlotChange({ ...slot, date })} />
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
