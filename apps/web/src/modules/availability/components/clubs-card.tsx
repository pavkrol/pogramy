import { clubIdsSchema } from "@pogramy/validation";
import { useState } from "react";

import { ClubPicker } from "@/shared/clubs/club-picker";
import type { Club } from "@/shared/clubs/clubs";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import type { AvailabilityMutations } from "../hooks";

interface ClubsCardProps {
  declared: Club[];
  clubs: Club[];
  mutations: AvailabilityMutations;
}

export const ClubsCard = ({ declared, clubs, mutations }: ClubsCardProps) => {
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string>();

  const open = () => {
    setSelected(declared.map((club) => club.id));
    setError(undefined);
    mutations.setClubs.reset();
    setEditing(true);
  };

  const save = () => {
    const parsed = clubIdsSchema.safeParse(selected);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    mutations.setClubs.mutate(parsed.data, { onSuccess: () => setEditing(false) });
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
      <SheetDialog open={editing} onOpenChange={setEditing} title="Twoje kluby">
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
          {mutations.setClubs.isError && (
            <Alert tone="error">
              <AlertTitle>Nie udało się zapisać. Sprawdź połączenie i spróbuj ponownie.</AlertTitle>
            </Alert>
          )}
          <div className="sticky bottom-0 pt-2">
            <Button
              size="lg"
              className="shadow-float"
              disabled={mutations.setClubs.isPending}
              onClick={save}
            >
              Zapisz kluby
            </Button>
          </div>
        </div>
      </SheetDialog>
    </section>
  );
};
