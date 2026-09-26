import type { ComponentProps } from "react";
import type { FieldError as FormError } from "react-hook-form";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

interface TextFieldProps extends ComponentProps<typeof Input> {
  id: string;
  label: string;
  error?: FormError;
}

export const TextField = ({ id, label, error, ...inputProps }: TextFieldProps) => (
  <Field>
    <FieldLabel htmlFor={id}>{label}</FieldLabel>
    <Input
      id={id}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-error` : undefined}
      {...inputProps}
    />
    <FieldError id={`${id}-error`} errors={[error]} />
  </Field>
);
