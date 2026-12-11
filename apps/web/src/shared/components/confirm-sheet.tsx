import { Trans } from "@lingui/react/macro";

import { SheetDialog } from "@/shared/components/sheet-dialog";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

interface ConfirmSheetProps {
  title: string;
  confirmLabel: string;
  isPending: boolean;
  failure?: string;
  onConfirm: () => void;
  onClose: () => void;
}

// A destructive step that needs a second tap, laid out like the block sheet (D-086).
export const ConfirmSheet = ({
  title,
  confirmLabel,
  isPending,
  failure,
  onConfirm,
  onClose,
}: ConfirmSheetProps) => (
  <SheetDialog
    open
    onOpenChange={(isOpen) => {
      if (!isOpen) {
        onClose();
      }
    }}
    title={title}
  >
    <div className="flex flex-col gap-1">
      {failure && (
        <Alert tone="error" className="mb-2">
          <AlertTitle>{failure}</AlertTitle>
        </Alert>
      )}
      <Button variant="destructive" size="lg" disabled={isPending} onClick={onConfirm}>
        {confirmLabel}
      </Button>
      <Button variant="ghost" size="lg" onClick={onClose}>
        <Trans>Anuluj</Trans>
      </Button>
    </div>
  </SheetDialog>
);
