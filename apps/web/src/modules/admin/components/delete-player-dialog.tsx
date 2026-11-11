import { useDeletePlayer } from "@/api/admin/mutations";
import type { AdminPlayerRow } from "@/api/admin/queries";
import { FAILURE, inlineFailure } from "@/api/errors";
import { DeleteAccountSheet } from "@/shared/components/delete-account-sheet";
import { showToast } from "@/shared/lib/toasts";

const DELETE_ERRORS = {
  INVALID_STATE: "Konta admina nie można usunąć.",
  NOT_FOUND: "To konto jest już usunięte.",
};

interface DeletePlayerDialogProps {
  player: AdminPlayerRow;
  onClose: () => void;
}

// ADM-05, D-093
export const DeletePlayerDialog = ({ player, onClose }: DeletePlayerDialogProps) => {
  const deletePlayer = useDeletePlayer();

  return (
    <DeleteAccountSheet
      title={`Usunąć konto gracza ${player.displayName}?`}
      consequences={[
        "Profil, kluby i dostępność znikną, a imię zastąpi „Usunięte konto”.",
        "Umówione gry i zaproszenia zostaną odwołane.",
        "Wiadomości zostaną usunięte.",
        "Historia gier i oceny zostaną u innych graczy, bez danych tego konta.",
      ]}
      note="Tego nie da się cofnąć. Gracz dostanie e-mail o usunięciu konta."
      displayName={player.displayName}
      isPending={deletePlayer.isPending}
      failure={inlineFailure(deletePlayer.error, FAILURE.deleteAccount, DELETE_ERRORS)}
      onConfirm={(displayName) =>
        deletePlayer.mutate(
          { id: player.id, displayName },
          {
            onSuccess: () => {
              showToast({ tone: "success", title: "Konto usunięte" });
              onClose();
            },
          },
        )
      }
      onClose={onClose}
    />
  );
};
