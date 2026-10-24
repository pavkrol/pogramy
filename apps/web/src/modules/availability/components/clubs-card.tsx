import { clubIdsSchema } from "@pogramy/validation";
import { useState } from "react";

import { useSetMyClubs } from "@/api/availability/mutations";
import type { Club } from "@/api/clubs/queries";
import { FAILURE, inlineFailure } from "@/api/errors";
import { ClubPicker } from "@/shared/components/club-picker";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

interface ClubsCardProps {
  declared: Club[];
  clubs: Club[];
  playerId: string;
}

export const ClubsCard = ({ declared, clubs, playerId }: ClubsCardProps) => {
  const setClubs = useSetMyClubs(playerId);
  const saveFailure = inlineFailure(setClubs.error, FAILURE.save);
  const [isEditing, setIsEditing] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string>();

  const open = () => {
    setSelected(declared.map((club) => club.id));
    setError(undefined);
    setClubs.reset();
    setIsEditing(true);
  };

  const save = () => {
    const parsed = clubIdsSchema.safeParse(selected);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    setClubs.mutate(parsed.data, { onSuccess: () => setIsEditing(false) });
  };

  return (
    <section className="flex flex-col gap-3 rounded-lg bg-card p-4 shadow-card lg:shadow-none">
      <div className="flex items-center justify-between">
        <h2 className="text-title-3">Twoje kluby</h2>
        <Button variant="link" className="-mr-3" onClick={open}>
          Zmień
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
      <SheetDialog open={isEditing} onOpenChange={setIsEditing} title="Twoje kluby">
        <div className="flex flex-col gap-5">
          <ClubPicker
            clubs={clubs}
            value={selected}
            onChange={(clubIds) => {
              setError(undefined);
              setSelected(clubIds);
            }}
            error={error ? { type: "validate", message: error } : undefined}
          />
          {saveFailure && (
            <Alert tone="error">
              <AlertTitle>{saveFailure}</AlertTitle>
            </Alert>
          )}
          <div className="sticky bottom-0 pt-2">
            <Button size="lg" className="shadow-float" disabled={setClubs.isPending} onClick={save}>
              Zapisz kluby
            </Button>
          </div>
        </div>
      </SheetDialog>
    </section>
  );
};
