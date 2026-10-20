import { ChevronDown } from "lucide-react";
import { type ComponentProps, useId } from "react";
import type { FieldError as FormError } from "react-hook-form";

import { formatTime, TIME_OPTIONS } from "@/shared/lib/time";
import { cn } from "@/shared/lib/utils";
import { FieldError } from "@/shared/ui/field";

const Select = ({ className, children, ...props }: ComponentProps<"select">) => (
  <div className={cn("relative", props.disabled && "opacity-40", className)}>
    <select
      className="h-control-lg w-full appearance-none rounded-md border border-input bg-card pr-11 pl-4 text-body text-foreground tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-error"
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
          Wybierz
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
