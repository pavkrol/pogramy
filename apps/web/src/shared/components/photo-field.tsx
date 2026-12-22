import { Trans, useLingui } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";
import { Camera, Trash2 } from "lucide-react";
import { type ChangeEvent, useEffect, useRef, useState } from "react";

import { inlineFailure } from "@/api/errors";
import { useRemovePhoto, useRequestPhotoReview, useUploadPhoto } from "@/api/profile/mutations";
import { myPhotoQuery } from "@/api/profile/queries";
import { Avatar } from "@/shared/components/avatar";
import { PhotoCropSheet } from "@/shared/components/photo-crop-sheet";
import { photoRejectionMessage } from "@/shared/lib/content-categories";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { FieldDescription, FieldLabel } from "@/shared/ui/field";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const codeOf = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error ? error.code : undefined;

interface PhotoFieldProps {
  // D-113: visitors share the demo account, so its photo cannot change.
  isDemo?: boolean;
}

// PRO-05, D-105, D-108: in the profile and in onboarding; a new photo waits for the check.
export const PhotoField = ({ isDemo = false }: PhotoFieldProps) => {
  const { t } = useLingui();
  const { data } = useQuery(myPhotoQuery);
  const upload = useUploadPhoto();
  const remove = useRemovePhoto();
  const request = useRequestPhotoReview();
  const inputRef = useRef<HTMLInputElement>(null);
  const [chosenSrc, setChosenSrc] = useState<string>();
  const [hasWrongType, setHasWrongType] = useState(false);

  useEffect(
    () => () => {
      if (chosenSrc) {
        URL.revokeObjectURL(chosenSrc);
      }
    },
    [chosenSrc],
  );

  const review = data?.photoReview;
  const isPending = review?.status === "PENDING" || review?.status === "IN_REVIEW";
  const isRejected = review?.status === "REJECTED";
  const shownPhoto = (isPending ? review.photo : null) ?? data?.profile.photo;
  const hasPhoto = Boolean(shownPhoto);
  const isUnreadable = codeOf(upload.error) === "VALIDATION_FAILED";
  const hasApprovedPhoto = Boolean(data?.profile.photo);
  const requestFailure = inlineFailure(
    request.error,
    t`Nie udało się wysłać prośby o sprawdzenie.`,
  );

  const nextStep = () => {
    if (!review?.canRequestReview) {
      return t`Wybierz inne, żeby inni mogli je zobaczyć.`;
    }
    return hasApprovedPhoto
      ? t`Wybierz inne albo poproś o sprawdzenie, jeśli to pomyłka. Do tego czasu inni widzą poprzednie zdjęcie.`
      : t`Wybierz inne albo poproś o sprawdzenie, jeśli to pomyłka.`;
  };

  const choosePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    setHasWrongType(!ACCEPTED_TYPES.includes(file.type));
    if (ACCEPTED_TYPES.includes(file.type)) {
      upload.reset();
      setChosenSrc(URL.createObjectURL(file));
    }
  };

  const savePhoto = (photo: Blob) =>
    upload.mutate(photo, { onSuccess: () => setChosenSrc(undefined) });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <FieldLabel htmlFor="photo">
          <span>
            <Trans>
              Zdjęcie <span className="text-muted-foreground">(opcjonalnie)</span>
            </Trans>
          </span>
        </FieldLabel>
        {isPending && (
          <Badge tone="warning">
            <Trans>W weryfikacji</Trans>
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-4">
        <Avatar src={shownPhoto?.url} className="size-22" />
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isDemo}
            onClick={() => inputRef.current?.click()}
          >
            <Camera className="size-4.5" aria-hidden />
            {hasPhoto ? t`Zmień zdjęcie` : t`Dodaj zdjęcie`}
          </Button>
          {hasPhoto && (
            <Button
              type="button"
              variant="ghost"
              disabled={isDemo || remove.isPending}
              onClick={() => remove.mutate()}
            >
              <Trash2 className="size-4.5" aria-hidden />
              <Trans>Usuń</Trans>
            </Button>
          )}
        </div>
        <input
          ref={inputRef}
          id="photo"
          type="file"
          accept={ACCEPTED_TYPES.join(",")}
          className="sr-only"
          tabIndex={-1}
          onChange={choosePhoto}
        />
      </div>
      {isDemo && (
        <FieldDescription>
          <Trans>Na koncie demonstracyjnym nie można zmieniać zdjęcia.</Trans>
        </FieldDescription>
      )}
      {isRejected && !upload.isPending && (
        <Alert tone="error">
          <AlertTitle>
            <Trans>Zdjęcie nie zostało zaakceptowane</Trans>
          </AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            <span>
              {review.rejectionMessage ?? photoRejectionMessage(review.rejectedCategory ?? "OTHER")}{" "}
              {nextStep()}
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
            {requestFailure && <p className="text-error-text">{requestFailure}</p>}
          </AlertDescription>
        </Alert>
      )}
      {(hasWrongType || isUnreadable) && (
        <Alert tone="error">
          <AlertTitle>
            <Trans>Wybierz zdjęcie JPEG, PNG albo WebP.</Trans>
          </AlertTitle>
        </Alert>
      )}
      {chosenSrc && (
        <PhotoCropSheet
          src={chosenSrc}
          isSaving={upload.isPending}
          onSave={savePhoto}
          onClose={() => setChosenSrc(undefined)}
        />
      )}
    </div>
  );
};
