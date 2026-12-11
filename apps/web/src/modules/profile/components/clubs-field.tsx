import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useState } from "react";
import type { FieldError as FormFieldError } from "react-hook-form";

import type { Club } from "@/api/clubs/queries";
import { ClubsSheet } from "@/shared/components/clubs-sheet";
import { Button } from "@/shared/ui/button";
import { FieldError } from "@/shared/ui/field";

interface ClubsFieldProps {
  clubs: Club[];
  value: string[];
  onChange: (clubIds: string[]) => void;
  error?: FormFieldError;
}

// D-100: the sheet only changes the form; „Zapisz zmiany” saves the clubs with the profile.
export const ClubsField = ({ clubs, value, onChange, error }: ClubsFieldProps) => {
  const [isChoosing, setIsChoosing] = useState(false);
  const chosen = clubs.filter((club) => value.includes(club.id));

  return (
    <div role="group" aria-labelledby="clubs-label" className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <span id="clubs-label" className="text-body-sm font-bold">
          <Trans>Gdzie zwykle grasz?</Trans>
        </span>
        <Button type="button" variant="link" className="-mr-3" onClick={() => setIsChoosing(true)}>
          <Trans>Zmień</Trans>
        </Button>
      </div>
      <ul className="flex flex-wrap gap-2">
        {chosen.map((club) => (
          <li
            key={club.id}
            className="rounded-full bg-secondary px-3 py-2 text-body-sm font-bold text-secondary-foreground"
          >
            {club.name}
          </li>
        ))}
      </ul>
      <FieldError errors={[error]} />
      <ClubsSheet
        open={isChoosing}
        onOpenChange={setIsChoosing}
        clubs={clubs}
        selected={value}
        confirmLabel={t`Gotowe`}
        onConfirm={(clubIds) => {
          onChange(clubIds);
          setIsChoosing(false);
        }}
      />
    </div>
  );
};
