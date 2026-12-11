import { t } from "@lingui/core/macro";
import { useState } from "react";

import { SheetDialog } from "@/shared/components/sheet-dialog";
import { showToast } from "@/shared/lib/toasts";
import { StepProgress } from "@/shared/ui/step-progress";

import { RatingForm, type RatingRequest } from "./rating-form";

const closeOnDismiss = (onClose: () => void) => (isOpen: boolean) => {
  if (!isOpen) {
    onClose();
  }
};

const confirmSaved = (count: number) =>
  showToast({ tone: "success", title: count > 1 ? t`Oceny zapisane` : t`Ocena zapisana` });

interface RatingSheetProps {
  request: RatingRequest;
  onClose: () => void;
}

// GAME-10, GAME-12: one game, from its card.
export const RatingSheet = ({ request, onClose }: RatingSheetProps) => (
  <SheetDialog open onOpenChange={closeOnDismiss(onClose)} title={t`Oceń grę`}>
    <RatingForm
      request={request}
      submitLabel={t`Zapisz ocenę`}
      onSaved={() => {
        confirmSaved(1);
        onClose();
      }}
      onCancel={onClose}
    />
  </SheetDialog>
);

interface RatingStepsSheetProps {
  requests: RatingRequest[];
  onClose: () => void;
}

// SYS-03, D-091: from the Start tile, every waiting rating in turn; the list is fixed when it opens.
export const RatingStepsSheet = ({ requests, onClose }: RatingStepsSheetProps) => {
  const [queue] = useState(requests);
  const [index, setIndex] = useState(0);
  const request = queue[index];
  if (!request) {
    return null;
  }
  const isLast = index === queue.length - 1;
  return (
    <SheetDialog open onOpenChange={closeOnDismiss(onClose)} title={t`Oceń grę`}>
      <div className="flex flex-col gap-5">
        {queue.length > 1 && (
          <StepProgress label={t`Ocena`} current={index + 1} total={queue.length} />
        )}
        <RatingForm
          key={request.id}
          request={request}
          submitLabel={isLast ? t`Zapisz ocenę` : t`Zapisz i dalej`}
          onSaved={() => {
            if (isLast) {
              confirmSaved(queue.length);
              onClose();
              return;
            }
            setIndex(index + 1);
          }}
          onCancel={onClose}
        />
      </div>
    </SheetDialog>
  );
};
