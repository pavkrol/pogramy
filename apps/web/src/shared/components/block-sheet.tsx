import { FAILURE, inlineFailure } from "@/api/errors";
import { useBlockPlayer } from "@/api/safety/mutations";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { showToast } from "@/shared/lib/toasts";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

const BLOCK_ERRORS = {
  NOT_FOUND: "Ten profil jest już niedostępny.",
  RATE_LIMITED: "W ciągu godziny można zablokować najwyżej 20 graczy. Spróbuj później.",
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
      title={`Zablokować gracza ${player.displayName}?`}
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 text-body">
          <p>
            {player.displayName} nie znajdzie Cię w wyszukiwaniu, nie zaprosi do gry i nie napisze
            do Ciebie. Wasze umówione gry i zaproszenia zostaną odwołane.
          </p>
          <p className="text-muted-foreground">
            {player.displayName} nie dostanie informacji o blokadzie.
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
                  showToast({ tone: "success", title: "Gracz zablokowany" });
                  onClose();
                },
              })
            }
          >
            Zablokuj
          </Button>
          <Button variant="ghost" size="lg" onClick={onClose}>
            Anuluj
          </Button>
        </div>
      </div>
    </SheetDialog>
  );
};
