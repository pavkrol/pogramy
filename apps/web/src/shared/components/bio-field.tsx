import { Trans } from "@lingui/react/macro";
import { BIO_MAX_LENGTH } from "@pogramy/validation";
import type { FieldError as FormFieldError, UseFormRegisterReturn } from "react-hook-form";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/shared/ui/field";
import { Textarea } from "@/shared/ui/textarea";

interface BioFieldProps {
  registration: UseFormRegisterReturn<"bio">;
  length: number;
  error?: FormFieldError;
}

// D-102: the counter shows the limit before the player reaches it.
export const BioField = ({ registration, length, error }: BioFieldProps) => (
  <Field>
    <FieldLabel htmlFor="bio">
      <Trans>Opis (opcjonalnie)</Trans>
    </FieldLabel>
    <Textarea
      id="bio"
      rows={4}
      maxLength={BIO_MAX_LENGTH}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? "bio-count bio-error" : "bio-count"}
      {...registration}
    />
    <FieldDescription id="bio-count" className="text-right tabular-nums">
      {length}/{BIO_MAX_LENGTH}
    </FieldDescription>
    <FieldError id="bio-error" errors={[error]} />
  </Field>
);
