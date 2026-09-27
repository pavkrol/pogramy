import type { ComponentProps, ReactNode } from "react";
import type { FieldError as FormError } from "react-hook-form";

import { cn } from "@/shared/lib/utils";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";

export interface TextFieldProps extends ComponentProps<typeof Input> {
  id: string;
  label: string;
  error?: FormError;
  description?: string;
  labelAside?: ReactNode;
  endAdornment?: ReactNode;
}

export const TextField = ({
  id,
  label,
  error,
  description,
  labelAside,
  endAdornment,
  className,
  ...inputProps
}: TextFieldProps) => {
  const describedBy = [description && `${id}-description`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ");

  return (
    <Field>
      <div className="flex items-baseline justify-between gap-3">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {labelAside}
      </div>
      <div className="relative">
        <Input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy || undefined}
          className={cn(endAdornment != null && "pr-13", className)}
          {...inputProps}
        />
        {endAdornment != null && <div className="absolute top-1 right-1">{endAdornment}</div>}
      </div>
      {description && <FieldDescription id={`${id}-description`}>{description}</FieldDescription>}
      <FieldError id={`${id}-error`} errors={[error]} />
    </Field>
  );
};
