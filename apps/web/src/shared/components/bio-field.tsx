import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { BIO_MAX_LENGTH } from "@pogramy/validation";
import type { FieldError as FormFieldError, UseFormRegisterReturn } from "react-hook-form";

import { inlineFailure } from "@/api/errors";
import { useRequestDescriptionReview } from "@/api/profile/mutations";
import { CONTENT_CATEGORY_MESSAGES, type ContentCategory } from "@/shared/lib/content-categories";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/shared/ui/field";
import { Textarea } from "@/shared/ui/textarea";

export interface DescriptionReview {
  status: "PENDING" | "IN_REVIEW" | "APPROVED" | "REJECTED";
  rejectedCategory?: ContentCategory | null;
  rejectionMessage?: string | null;
  canRequestReview: boolean;
}

interface BioFieldProps {
  registration: UseFormRegisterReturn<"bio">;
  length: number;
  error?: FormFieldError;
  // D-105: the check of the saved text, shown only while the field holds that text.
  review?: DescriptionReview | null;
}

// D-102: the counter shows the limit before the player reaches it.
export const BioField = ({ registration, length, error, review }: BioFieldProps) => {
  const request = useRequestDescriptionReview();
  const isWaiting = review?.status === "PENDING" || review?.status === "IN_REVIEW";
  const isRejected = review?.status === "REJECTED";
  const failure = inlineFailure(request.error, t`Nie udało się wysłać prośby o sprawdzenie.`);

  return (
    <Field>
      <div className="flex items-center gap-2">
        <FieldLabel htmlFor="bio">
          <Trans>Opis (opcjonalnie)</Trans>
        </FieldLabel>
        {isWaiting && (
          <Badge tone="warning">
            <Trans>W weryfikacji</Trans>
          </Badge>
        )}
      </div>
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
      {isRejected && (
        <Alert tone="error">
          <AlertTitle>
            <Trans>Opis nie został zaakceptowany</Trans>
          </AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            <span>
              {review.rejectionMessage ??
                CONTENT_CATEGORY_MESSAGES[review.rejectedCategory ?? "OTHER"]}{" "}
              {review.canRequestReview
                ? t`Zmień go albo poproś o sprawdzenie, jeśli to pomyłka. Do tego czasu inni widzą poprzedni opis.`
                : t`Zmień go, żeby inni mogli go zobaczyć.`}
            </span>
            {review.canRequestReview && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={request.isPending}
                onClick={() => request.mutate()}
              >
                <Trans>Poproś o sprawdzenie</Trans>
              </Button>
            )}
            {failure && <p className="text-error-text">{failure}</p>}
          </AlertDescription>
        </Alert>
      )}
    </Field>
  );
};
