import { Check } from "lucide-react";
import type { ReactNode } from "react";
import type { FieldError as FormError, UseFormRegisterReturn } from "react-hook-form";

import { cn } from "@/shared/lib/utils";
import { FieldDescription, FieldError } from "@/shared/ui/field";

export interface Choice<T extends string> {
  value: T;
  label: string;
}

interface ChoiceGroupProps<T extends string> {
  id: string;
  legend: string;
  description?: ReactNode;
  choices: Choice<T>[];
  error?: FormError;
  // A form passes `registration`; outside a form the group is controlled with `value`.
  registration?: UseFormRegisterReturn;
  value?: T;
  onValueChange?: (value: T) => void;
  // In a narrow desktop column equal cards cut a long label; these take the width their label needs.
  isFittedOnDesktop?: boolean;
}

export const ChoiceGroup = <T extends string>({
  id,
  legend,
  description,
  choices,
  error,
  registration,
  value,
  onValueChange,
  isFittedOnDesktop = false,
}: ChoiceGroupProps<T>) => (
  <fieldset
    className="flex flex-col gap-2"
    aria-describedby={error ? `${id}-error` : undefined}
    aria-invalid={Boolean(error)}
  >
    <legend className="mb-2 text-body-sm font-bold">{legend}</legend>
    {description != null && (
      <FieldDescription className="-mt-1 mb-1">{description}</FieldDescription>
    )}
    <div className="flex gap-2">
      {choices.map((choice) => (
        <label
          key={choice.value}
          className={cn(
            "group relative flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md border border-input bg-card px-4 text-body-sm font-bold whitespace-nowrap transition has-checked:border-2 has-checked:border-secondary-foreground has-checked:bg-secondary has-checked:text-secondary-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background",
            isFittedOnDesktop && "lg:flex-auto lg:px-3",
          )}
        >
          {registration ? (
            <input type="radio" value={choice.value} className="sr-only" {...registration} />
          ) : (
            <input
              type="radio"
              name={id}
              value={choice.value}
              className="sr-only"
              checked={value === choice.value}
              onChange={() => onValueChange?.(choice.value)}
            />
          )}
          <Check
            aria-hidden
            className="hidden size-4 shrink-0 group-has-checked:block"
            strokeWidth={2.6}
          />
          {choice.label}
        </label>
      ))}
    </div>
    <FieldError id={`${id}-error`} errors={[error]} />
  </fieldset>
);
