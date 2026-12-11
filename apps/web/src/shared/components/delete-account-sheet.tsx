import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useState } from "react";

import { SheetDialog } from "@/shared/components/sheet-dialog";
import { TextField } from "@/shared/components/text-field";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

interface DeleteAccountSheetProps {
  title: string;
  consequences: string[];
  note: string;
  // The account's name, typed in again to confirm (D-093).
  displayName: string;
  isPending: boolean;
  failure?: string;
  onConfirm: (typedName: string) => void;
  onClose: () => void;
}

// ACC-06, ADM-05
export const DeleteAccountSheet = ({
  title,
  consequences,
  note,
  displayName,
  isPending,
  failure,
  onConfirm,
  onClose,
}: DeleteAccountSheetProps) => {
  const [typedName, setTypedName] = useState("");
  const isConfirmed = typedName.trim() === displayName;

  return (
    <SheetDialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      title={title}
    >
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (isConfirmed) {
            onConfirm(typedName);
          }
        }}
      >
        <ul className="flex flex-col gap-2 text-body">
          {consequences.map((consequence) => (
            <li key={consequence} className="flex gap-2.5">
              <span
                aria-hidden
                className="mt-2.5 size-1.5 shrink-0 rounded-full bg-muted-foreground"
              />
              {consequence}
            </li>
          ))}
        </ul>
        <p className="text-body font-bold">{note}</p>
        <TextField
          id="delete-account-name"
          label={t`Wpisz „${displayName}”, żeby potwierdzić`}
          placeholder={displayName}
          autoComplete="off"
          value={typedName}
          onChange={(event) => setTypedName(event.target.value)}
        />
        <div className="sticky -bottom-8 -mx-5 -mb-8 flex flex-col gap-1 border-t border-border bg-background px-5 pt-3 pb-8 lg:bottom-0 lg:-mx-7 lg:mb-0 lg:px-7 lg:pb-0">
          {failure && (
            <Alert tone="error" className="mb-2">
              <AlertTitle>{failure}</AlertTitle>
            </Alert>
          )}
          <Button
            type="submit"
            variant="destructive"
            size="lg"
            disabled={!isConfirmed || isPending}
          >
            <Trans>Usuń konto</Trans>
          </Button>
          <Button type="button" variant="ghost" size="lg" onClick={onClose}>
            <Trans>Anuluj</Trans>
          </Button>
        </div>
      </form>
    </SheetDialog>
  );
};
