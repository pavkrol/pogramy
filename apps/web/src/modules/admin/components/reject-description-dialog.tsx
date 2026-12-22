import { zodResolver } from "@hookform/resolvers/zod";
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import {
  CONTENT_CATEGORIES,
  rejectDescriptionSchema,
  REJECTION_MESSAGE_MAX_LENGTH,
} from "@pogramy/validation";
import { Controller, useForm, useWatch } from "react-hook-form";

import { useReviewDescription } from "@/api/admin/mutations";
import { applyFieldErrors, inlineFailure } from "@/api/errors";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { CONTENT_CATEGORY_LABELS } from "@/shared/lib/content-categories";
import { showToast } from "@/shared/lib/toasts";
import { Button } from "@/shared/ui/button";
import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Textarea } from "@/shared/ui/textarea";

import { SheetFooter } from "./sheet-footer";

interface RejectDescriptionDialogProps {
  description: { id: string; text: string; playerName: string };
  onClose: () => void;
}

// ADM-09, D-105: the owner sees the chosen reason, or the admin's own words for „Inne”, next to the description.
export const RejectDescriptionDialog = ({ description, onClose }: RejectDescriptionDialogProps) => {
  const review = useReviewDescription();
  const form = useForm({
    resolver: zodResolver(rejectDescriptionSchema),
    defaultValues: { category: undefined, message: "" },
  });
  const [category, message] = useWatch({ control: form.control, name: ["category", "message"] });
  const isOther = category === "OTHER";
  const canSubmit = category !== undefined && (!isOther || Boolean(message?.trim()));
  const { errors } = form.formState;

  const submit = form.handleSubmit((input) =>
    review.mutate(
      { id: description.id, ...input },
      {
        onSuccess: () => {
          showToast({ tone: "success", title: t`Opis odrzucony` });
          onClose();
        },
        onError: (error) => applyFieldErrors(form, error),
      },
    ),
  );

  return (
    <SheetDialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      title={t`Odrzucić opis?`}
      description={`${description.playerName} · ${description.text}`}
    >
      <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
        <Field>
          <FieldLabel id="description-reason-label">
            <Trans>Powód</Trans>
          </FieldLabel>
          <Controller
            control={form.control}
            name="category"
            render={({ field }) => (
              <RadioGroup
                aria-labelledby="description-reason-label"
                value={field.value ?? null}
                onValueChange={field.onChange}
              >
                {CONTENT_CATEGORIES.map((value) => (
                  <label
                    key={value}
                    className="flex min-h-11 items-center gap-3 text-body font-semibold"
                  >
                    <RadioGroupItem value={value} />
                    {CONTENT_CATEGORY_LABELS[value]}
                  </label>
                ))}
              </RadioGroup>
            )}
          />
        </Field>
        {isOther && (
          <Field>
            <FieldLabel htmlFor="rejection-message">
              <Trans>Wiadomość dla gracza</Trans>
            </FieldLabel>
            <Textarea
              id="rejection-message"
              className="min-h-20"
              maxLength={REJECTION_MESSAGE_MAX_LENGTH}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={errors.message ? "rejection-message-error" : undefined}
              {...form.register("message")}
            />
            <FieldError id="rejection-message-error" errors={[errors.message]} />
          </Field>
        )}
        <p className="text-body-sm text-muted-foreground">
          {isOther
            ? t`Gracz zobaczy tę wiadomość przy opisie i w mailu.`
            : t`Gracz zobaczy powód przy swoim opisie.`}
        </p>
        <SheetFooter
          failure={inlineFailure(review.error, t`Nie udało się odrzucić opisu.`, {
            NOT_FOUND: t`Ten opis został już zmieniony albo rozpatrzony.`,
          })}
        >
          <Button
            type="submit"
            variant="destructive"
            size="lg"
            disabled={!canSubmit || review.isPending}
          >
            <Trans>Odrzuć opis</Trans>
          </Button>
          <Button type="button" variant="ghost" size="lg" onClick={onClose}>
            <Trans>Anuluj</Trans>
          </Button>
        </SheetFooter>
      </form>
    </SheetDialog>
  );
};
