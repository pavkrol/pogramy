import { t } from "@lingui/core/macro";
import { useId } from "react";

import { ChoiceGroup } from "@/shared/components/choice-group";
import { DayField } from "@/shared/components/day-field";
import { TimeSelect } from "@/shared/components/time-select";
import { FieldError } from "@/shared/ui/field";

export interface SlotDraft {
  date?: string;
  start?: number;
  end?: number;
}

type HoursMode = "day" | "hours";

const HOURS_CHOICES: { value: HoursMode; label: string }[] = [
  {
    value: "day",
    get label() {
      return t`Cały dzień`;
    },
  },
  {
    value: "hours",
    get label() {
      return t`Wybrane godziny`;
    },
  },
];

interface SlotFieldsProps {
  slot: SlotDraft;
  onSlotChange: (slot: SlotDraft) => void;
  // „Wybrane godziny” is chosen, with or without the hours filled in yet.
  isHoursMode: boolean;
  onHoursModeChange: (isHoursMode: boolean) => void;
  error?: string;
}

// D-095: the whole day unless the player asks for hours; going back clears them.
export const SlotFields = ({
  slot,
  onSlotChange,
  isHoursMode,
  onHoursModeChange,
  error,
}: SlotFieldsProps) => {
  // The desktop column and the filters sheet can be on the page together; radios group by name.
  const hoursId = useId();
  return (
    <div className="flex flex-col gap-4">
      <DayField date={slot.date} onDateChange={(date) => onSlotChange({ ...slot, date })} />
      <div className="flex flex-col gap-2.5">
        <ChoiceGroup
          id={hoursId}
          legend={t`Godziny`}
          isFittedOnDesktop
          choices={HOURS_CHOICES}
          value={isHoursMode ? "hours" : "day"}
          onValueChange={(mode) => {
            onHoursModeChange(mode === "hours");
            if (mode === "day") {
              onSlotChange({ ...slot, start: undefined, end: undefined });
            }
          }}
        />
        {isHoursMode && (
          <div className="grid grid-cols-2 gap-2.5">
            <TimeSelect
              name="start"
              value={slot.start}
              onChange={(start) => onSlotChange({ ...slot, start })}
            />
            <TimeSelect
              name="end"
              value={slot.end}
              onChange={(end) => onSlotChange({ ...slot, end })}
            />
          </div>
        )}
      </div>
      <FieldError errors={[error ? { message: error } : undefined]} />
    </div>
  );
};
