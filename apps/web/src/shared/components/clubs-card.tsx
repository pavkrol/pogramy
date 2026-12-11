import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useState } from "react";

import { useSetMyClubs } from "@/api/availability/mutations";
import type { Club } from "@/api/clubs/queries";
import { FAILURE, inlineFailure } from "@/api/errors";
import { ClubsSheet } from "@/shared/components/clubs-sheet";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

interface ClubsCardProps {
  declared: Club[];
  clubs: Club[];
  playerId: string;
}

// AVL-01, D-100: saves as soon as the sheet is confirmed; the profile form has its own field.
export const ClubsCard = ({ declared, clubs, playerId }: ClubsCardProps) => {
  const setClubs = useSetMyClubs(playerId);
  const saveFailure = inlineFailure(setClubs.error, FAILURE.save);
  const [isEditing, setIsEditing] = useState(false);

  const openSheet = () => {
    setClubs.reset();
    setIsEditing(true);
  };

  return (
    <section className="flex flex-col gap-3 rounded-lg bg-card p-4 shadow-card lg:shadow-none">
      <div className="flex items-center justify-between">
        <h2 className="text-title-3">
          <Trans>Twoje kluby</Trans>
        </h2>
        <Button variant="link" className="-mr-3" onClick={openSheet}>
          <Trans>Zmień</Trans>
        </Button>
      </div>
      <ul className="flex flex-wrap gap-2">
        {declared.map((club) => (
          <li
            key={club.id}
            className="rounded-full bg-secondary px-3 py-2 text-body-sm font-bold text-secondary-foreground"
          >
            {club.name}
          </li>
        ))}
      </ul>
      <ClubsSheet
        open={isEditing}
        onOpenChange={setIsEditing}
        clubs={clubs}
        selected={declared.map((club) => club.id)}
        confirmLabel={t`Zapisz kluby`}
        isPending={setClubs.isPending}
        onConfirm={(clubIds) => setClubs.mutate(clubIds, { onSuccess: () => setIsEditing(false) })}
      >
        {saveFailure && (
          <Alert tone="error">
            <AlertTitle>{saveFailure}</AlertTitle>
          </Alert>
        )}
      </ClubsSheet>
    </section>
  );
};
