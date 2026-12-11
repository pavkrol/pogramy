import { Trans } from "@lingui/react/macro";
import type { FieldError as FormFieldError, UseFormRegisterReturn } from "react-hook-form";

import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { Textarea } from "@/shared/ui/textarea";

interface DecisionFieldsProps {
  note: UseFormRegisterReturn;
  message: UseFormRegisterReturn;
  noteError?: FormFieldError;
  messageError?: FormFieldError;
}

// D-087: the note stays in the panel; the message goes to the reporter with the notifications module.
export const DecisionFields = ({ note, message, noteError, messageError }: DecisionFieldsProps) => (
  <>
    <Field>
      <FieldLabel htmlFor="admin-note">
        <Trans>Notatka dla adminów</Trans>
      </FieldLabel>
      <Textarea
        id="admin-note"
        aria-invalid={Boolean(noteError)}
        aria-describedby={noteError ? "admin-note-error" : undefined}
        {...note}
      />
      <FieldError id="admin-note-error" errors={[noteError]} />
    </Field>
    <Field>
      <FieldLabel htmlFor="reporter-message">
        <Trans>Wiadomość do zgłaszającego (opcjonalnie)</Trans>
      </FieldLabel>
      <Textarea
        id="reporter-message"
        aria-invalid={Boolean(messageError)}
        aria-describedby={messageError ? "reporter-message-error" : undefined}
        {...message}
      />
      <FieldError id="reporter-message-error" errors={[messageError]} />
    </Field>
    <p className="text-body-sm text-muted-foreground">
      <Trans>
        Zgłaszający dostanie ją w powiadomieniu. Bez wiadomości dostanie standardową informację o
        decyzji.
      </Trans>
    </p>
  </>
);
