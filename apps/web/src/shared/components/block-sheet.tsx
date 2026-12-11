import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";

import { FAILURE, inlineFailure } from "@/api/errors";
import { useBlockPlayer } from "@/api/safety/mutations";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { showToast } from "@/shared/lib/toasts";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

const BLOCK_ERRORS = {
  get NOT_FOUND() {
    return t`Ten profil jest już niedostępny.`;
  },
  get RATE_LIMITED() {
    return t`W ciągu godziny można zablokować najwyżej 20 graczy. Spróbuj później.`;
  },
};

interface BlockSheetProps {
  player: { id: string; displayName: string };
  onClose: () => void;
}

// SEC-01, D-086: the blocked player is not told (D-020).
export const BlockSheet = ({ player, onClose }: BlockSheetProps) => {
  const block = useBlockPlayer();
  const failure = inlineFailure(block.error, FAILURE.block, BLOCK_ERRORS);

  return (
    <SheetDialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      title={t`Zablokować gracza ${player.displayName}?`}
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 text-body">
          <p>
            <Trans>
              {player.displayName} nie znajdzie Cię w wyszukiwaniu, nie zaprosi do gry i nie napisze
              do Ciebie. Wasze umówione gry i zaproszenia zostaną odwołane.
            </Trans>
          </p>
          <p className="text-muted-foreground">
            <Trans>{player.displayName} nie dostanie informacji o blokadzie.</Trans>
          </p>
        </div>
        <div className="sticky -bottom-8 -mx-5 -mb-8 flex flex-col gap-1 border-t border-border bg-background px-5 pt-3 pb-8 lg:bottom-0 lg:-mx-7 lg:mb-0 lg:px-7 lg:pb-0">
          {failure && (
            <Alert tone="error" className="mb-2">
              <AlertTitle>{failure}</AlertTitle>
            </Alert>
          )}
          <Button
            variant="destructive"
            size="lg"
            disabled={block.isPending}
            onClick={() =>
              block.mutate(player.id, {
                onSuccess: () => {
                  showToast({ tone: "success", title: t`Gracz zablokowany` });
                  onClose();
                },
              })
            }
          >
            <Trans>Zablokuj</Trans>
          </Button>
          <Button variant="ghost" size="lg" onClick={onClose}>
            <Trans>Anuluj</Trans>
          </Button>
        </div>
      </div>
    </SheetDialog>
  );
};
