import { useDeleteOneOffWindow, useDeleteRecurringWindows } from "@/api/availability/mutations";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { formatRange } from "@/shared/lib/time";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import { formatOneOffDate, weekdaysLabel } from "../terms";
import type { SavedTerm } from "./terms-list";

const describe = (term: SavedTerm) =>
  term.kind === "recurring"
    ? `${weekdaysLabel(term.group.weekdays)} · ${formatRange(term.group.start, term.group.end)}`
    : `${formatOneOffDate(term.term.date)} · ${formatRange(term.term.start, term.term.end)}`;

interface DeleteTermDialogProps {
  term: SavedTerm | null;
  playerId: string;
  onClose: () => void;
}

export const DeleteTermDialog = ({ term, playerId, onClose }: DeleteTermDialogProps) => {
  const deleteRecurring = useDeleteRecurringWindows(playerId);
  const deleteOneOff = useDeleteOneOffWindow(playerId);
  const pending = deleteRecurring.isPending || deleteOneOff.isPending;
  const failed = deleteRecurring.isError || deleteOneOff.isError;

  const remove = () => {
    if (term?.kind === "recurring") {
      deleteRecurring.mutate(term.group.ids, { onSuccess: onClose });
    } else if (term?.kind === "one-off") {
      deleteOneOff.mutate(term.term.id, { onSuccess: onClose });
    }
  };

  return (
    <SheetDialog
      open={term !== null}
      onOpenChange={(open) => {
        if (!open) {
          deleteRecurring.reset();
          deleteOneOff.reset();
          onClose();
        }
      }}
      title="Usunąć termin?"
      description={term ? describe(term) : undefined}
    >
      <div className="flex flex-col gap-5">
        <p className="text-body-sm text-muted-foreground">
          Zaproszeń, które już masz, to nie zmieni.
        </p>
        {failed && (
          <Alert tone="error">
            <AlertTitle>Nie udało się usunąć. Sprawdź połączenie i spróbuj ponownie.</AlertTitle>
          </Alert>
        )}
        <div className="flex flex-col gap-1">
          <Button variant="destructive" size="lg" disabled={pending} onClick={remove}>
            Usuń termin
          </Button>
          <Button variant="ghost" size="lg" disabled={pending} onClick={onClose}>
            Anuluj
          </Button>
        </div>
      </div>
    </SheetDialog>
  );
};
