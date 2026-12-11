import { Trans } from "@lingui/react/macro";
import { useId } from "react";
import type { FieldError as FormError } from "react-hook-form";

import { formatTime, TIME_OPTIONS } from "@/shared/lib/time";
import { cn } from "@/shared/lib/utils";
import { FieldError } from "@/shared/ui/field";
import { Select } from "@/shared/ui/select";

interface TimeSelectProps {
  name: "start" | "end";
  value?: number;
  onChange: (minutes: number) => void;
  onBlur?: () => void;
  error?: FormError;
  disabled?: boolean;
}

export const TimeSelect = ({ name, value, onChange, onBlur, error, disabled }: TimeSelectProps) => {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className={cn("text-body-sm font-bold", disabled && "opacity-40")}>
        {name === "start" ? "Od" : "Do"}
      </label>
      <Select
        id={id}
        value={value === undefined ? "" : String(value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange(Number(event.target.value))}
        onBlur={onBlur}
        disabled={disabled}
      >
        <option value="" disabled>
          <Trans>Wybierz</Trans>
        </option>
        {TIME_OPTIONS.map((minutes) => (
          <option key={minutes} value={minutes}>
            {formatTime(minutes)}
          </option>
        ))}
      </Select>
      <FieldError id={`${id}-error`} errors={[error]} />
    </div>
  );
};
