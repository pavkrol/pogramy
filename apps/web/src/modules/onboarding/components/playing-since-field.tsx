import { ChevronDown } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { type Control, useController } from "react-hook-form";

import { warsawToday } from "@/shared/lib/dates";
import { cn } from "@/shared/lib/utils";
import { FieldDescription, FieldError } from "@/shared/ui/field";

import { FIRST_PLAYING_YEAR, MONTHS } from "../constants";
import type { OnboardingValues } from "../onboarding-form";

const Select = ({ className, children, ...props }: ComponentProps<"select">) => (
  <div className={cn("relative", className)}>
    <select
      className="h-control-lg w-full appearance-none rounded-md border border-input bg-card pr-11 pl-4 text-body text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-error aria-invalid:outline-1 aria-invalid:-outline-offset-2 aria-invalid:outline-error"
      {...props}
    >
      {children}
    </select>
    <ChevronDown
      aria-hidden
      className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted-foreground"
    />
  </div>
);

const toDate = (year: string, month: string) =>
  year && month ? `${year}-${month.padStart(2, "0")}-01` : "";

export const PlayingSinceField = ({ control }: { control: Control<OnboardingValues> }) => {
  const { field, fieldState } = useController({ control, name: "playingSince" });
  const [initialYear = "", initialMonth = ""] = field.value.split("-");
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth ? String(Number(initialMonth)) : "");
  const currentYear = warsawToday().getUTCFullYear();
  const years = Array.from(
    { length: currentYear - FIRST_PLAYING_YEAR + 1 },
    (_, index) => currentYear - index,
  );
  const invalid = Boolean(fieldState.error);

  // Picking the month first must not flag the still-empty year; "Dalej" reports an incomplete date.
  const onBlur = () => {
    if (year && month) {
      field.onBlur();
    }
  };

  const update = (nextYear: string, nextMonth: string) => {
    setYear(nextYear);
    setMonth(nextMonth);
    field.onChange(toDate(nextYear, nextMonth));
  };

  return (
    <fieldset
      className="flex flex-col gap-2"
      aria-describedby="playingSince-description playingSince-error"
    >
      <legend className="mb-2 text-body-sm font-bold">Od kiedy grasz w padla?</legend>
      <div className="grid grid-cols-[3fr_2fr] gap-2">
        <Select
          aria-label="Miesiąc"
          aria-invalid={invalid}
          value={month}
          onChange={(event) => update(year, event.target.value)}
          onBlur={onBlur}
        >
          <option value="" disabled>
            miesiąc
          </option>
          {MONTHS.map((name, index) => (
            <option key={name} value={String(index + 1)}>
              {name}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Rok"
          aria-invalid={invalid}
          value={year}
          onChange={(event) => update(event.target.value, month)}
          onBlur={onBlur}
        >
          <option value="" disabled>
            rok
          </option>
          {years.map((option) => (
            <option key={option} value={String(option)}>
              {option}
            </option>
          ))}
        </Select>
      </div>
      <FieldDescription id="playingSince-description">Wystarczy mniej więcej.</FieldDescription>
      <FieldError id="playingSince-error" errors={[fieldState.error]} />
    </fieldset>
  );
};
