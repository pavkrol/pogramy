import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";

import { useDeleteOneOffWindow, useDeleteRecurringWindows } from "@/api/availability/mutations";
import { FAILURE, inlineFailure } from "@/api/errors";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { formatDayWithDate } from "@/shared/lib/dates";
import { weekdaysLabel } from "@/shared/lib/recurring";
import { formatRange } from "@/shared/lib/time";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import type { SavedWindow } from "./windows-list";

const describe = (saved: SavedWindow) =>
  saved.kind === "recurring"
    ? `${weekdaysLabel(saved.group.weekdays)} · ${formatRange(saved.group.start, saved.group.end)}`
    : `${formatDayWithDate(saved.oneOff.date)} · ${formatRange(saved.oneOff.start, saved.oneOff.end)}`;

interface DeleteWindowDialogProps {
  saved: SavedWindow | null;
  playerId: string;
  onClose: () => void;
}

export const DeleteWindowDialog = ({ saved, playerId, onClose }: DeleteWindowDialogProps) => {
  const deleteRecurring = useDeleteRecurringWindows(playerId);
  const deleteOneOff = useDeleteOneOffWindow(playerId);
  const isPending = deleteRecurring.isPending || deleteOneOff.isPending;
  const failure = inlineFailure(deleteRecurring.error ?? deleteOneOff.error, FAILURE.delete);

  const remove = () => {
    if (saved?.kind === "recurring") {
      deleteRecurring.mutate(saved.group.ids, { onSuccess: onClose });
    } else if (saved?.kind === "one-off") {
      deleteOneOff.mutate(saved.oneOff.id, { onSuccess: onClose });
    }
  };

  return (
    <SheetDialog
      open={saved !== null}
      onOpenChange={(open) => {
        if (!open) {
          deleteRecurring.reset();
          deleteOneOff.reset();
          onClose();
        }
      }}
      title={t`Usunąć termin?`}
      description={saved ? describe(saved) : undefined}
    >
      <div className="flex flex-col gap-5">
        {failure && (
          <Alert tone="error">
            <AlertTitle>{failure}</AlertTitle>
          </Alert>
        )}
        <div className="flex flex-col gap-1">
          <Button variant="destructive" size="lg" disabled={isPending} onClick={remove}>
            <Trans>Usuń termin</Trans>
          </Button>
          <Button variant="ghost" size="lg" disabled={isPending} onClick={onClose}>
            <Trans>Anuluj</Trans>
          </Button>
        </div>
      </div>
    </SheetDialog>
  );
};
