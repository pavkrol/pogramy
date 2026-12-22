import { zodResolver } from "@hookform/resolvers/zod";
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import {
  CONTENT_CATEGORIES,
  rejectContentSchema,
  REJECTION_MESSAGE_MAX_LENGTH,
} from "@pogramy/validation";
import { Controller, useForm, useWatch } from "react-hook-form";

import { useReviewDescription, useReviewPhoto } from "@/api/admin/mutations";
import { applyFieldErrors, inlineFailure } from "@/api/errors";
import { Avatar } from "@/shared/components/avatar";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { CONTENT_CATEGORY_LABELS } from "@/shared/lib/content-categories";
import { showToast } from "@/shared/lib/toasts";
import { Button } from "@/shared/ui/button";
import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Textarea } from "@/shared/ui/textarea";

import { SheetFooter } from "./sheet-footer";

export type RejectedContent =
  | { kind: "DESCRIPTION"; id: string; playerName: string; text: string }
  | { kind: "PHOTO"; id: string; playerName: string; thumbnailUrl: string };

interface RejectContentDialogProps {
  content: RejectedContent;
  onClose: () => void;
}

const textsOf = (content: RejectedContent) =>
  content.kind === "PHOTO"
    ? {
        title: t`Odrzucić zdjęcie?`,
        submit: t`Odrzuć zdjęcie`,
        done: t`Zdjęcie odrzucone`,
        hint: t`Gracz zobaczy powód przy swoim zdjęciu.`,
        hintOther: t`Gracz zobaczy tę wiadomość przy zdjęciu i w mailu.`,
        failure: t`Nie udało się odrzucić zdjęcia.`,
        gone: t`To zdjęcie zostało już zmienione albo rozpatrzone.`,
      }
    : {
        title: t`Odrzucić opis?`,
        submit: t`Odrzuć opis`,
        done: t`Opis odrzucony`,
        hint: t`Gracz zobaczy powód przy swoim opisie.`,
        hintOther: t`Gracz zobaczy tę wiadomość przy opisie i w mailu.`,
        failure: t`Nie udało się odrzucić opisu.`,
        gone: t`Ten opis został już zmieniony albo rozpatrzony.`,
      };

// ADM-09, D-105: the owner sees the chosen reason, or the admin's own words for „Inne”, next to the content.
export const RejectContentDialog = ({ content, onClose }: RejectContentDialogProps) => {
  const reviewDescription = useReviewDescription();
  const reviewPhoto = useReviewPhoto();
  const review = content.kind === "PHOTO" ? reviewPhoto : reviewDescription;
  const texts = textsOf(content);
  const form = useForm({
    resolver: zodResolver(rejectContentSchema),
    defaultValues: { category: undefined, message: "" },
  });
  const [category, message] = useWatch({ control: form.control, name: ["category", "message"] });
  const isOther = category === "OTHER";
  const canSubmit = category !== undefined && (!isOther || Boolean(message?.trim()));
  const { errors } = form.formState;

  const submit = form.handleSubmit((input) =>
    review.mutate(
      { id: content.id, ...input },
      {
        onSuccess: () => {
          showToast({ tone: "success", title: texts.done });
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
      title={texts.title}
      description={content.kind === "PHOTO" ? undefined : `${content.playerName} · ${content.text}`}
    >
      <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
        {content.kind === "PHOTO" && (
          <span className="flex items-center gap-3 text-body-sm text-muted-foreground">
            <Avatar src={content.thumbnailUrl} className="size-16" />
            {content.playerName}
          </span>
        )}
        <Field>
          <FieldLabel id="content-reason-label">
            <Trans>Powód</Trans>
          </FieldLabel>
          <Controller
            control={form.control}
            name="category"
            render={({ field }) => (
              <RadioGroup
                aria-labelledby="content-reason-label"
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
          {isOther ? texts.hintOther : texts.hint}
        </p>
        <SheetFooter
          failure={inlineFailure(review.error, texts.failure, { NOT_FOUND: texts.gone })}
        >
          <Button
            type="submit"
            variant="destructive"
            size="lg"
            disabled={!canSubmit || review.isPending}
          >
            {texts.submit}
          </Button>
          <Button type="button" variant="ghost" size="lg" onClick={onClose}>
            <Trans>Anuluj</Trans>
          </Button>
        </SheetFooter>
      </form>
    </SheetDialog>
  );
};
