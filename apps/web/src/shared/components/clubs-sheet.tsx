import { t } from "@lingui/core/macro";
import { clubIdsSchema } from "@pogramy/validation";
import { type ReactNode, useState } from "react";

import type { Club } from "@/api/clubs/queries";
import { ClubPicker } from "@/shared/components/club-picker";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { Button } from "@/shared/ui/button";

interface ClubsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clubs: Club[];
  selected: string[];
  confirmLabel: string;
  isPending?: boolean;
  onConfirm: (clubIds: string[]) => void;
  children?: ReactNode;
}

// The choice resets to `selected` on every open; the caller decides whether confirming saves.
export const ClubsSheet = ({
  open,
  onOpenChange,
  clubs,
  selected,
  confirmLabel,
  isPending = false,
  onConfirm,
  children,
}: ClubsSheetProps) => {
  const [choice, setChoice] = useState(selected);
  const [error, setError] = useState<string>();
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setChoice(selected);
      setError(undefined);
    }
  }

  const confirm = () => {
    const parsed = clubIdsSchema.safeParse(choice);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    onConfirm(parsed.data);
  };

  return (
    <SheetDialog open={open} onOpenChange={onOpenChange} title={t`Twoje kluby`}>
      <div className="flex flex-col gap-5">
        <ClubPicker
          clubs={clubs}
          value={choice}
          onChange={(clubIds) => {
            setError(undefined);
            setChoice(clubIds);
          }}
          error={error ? { type: "validate", message: error } : undefined}
        />
        {children}
        <div className="sticky bottom-0 pt-2">
          <Button size="lg" className="shadow-float" disabled={isPending} onClick={confirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </SheetDialog>
  );
};
