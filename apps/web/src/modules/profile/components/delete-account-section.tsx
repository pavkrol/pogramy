import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useNavigate } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { useState } from "react";

import { FAILURE, inlineFailure } from "@/api/errors";
import { useDeleteAccount } from "@/api/profile/mutations";
import { DeleteAccountSheet } from "@/shared/components/delete-account-sheet";
import { Button } from "@/shared/ui/button";

const DELETE_ERRORS = {
  get INVALID_STATE() {
    return t`Jesteś jedynym adminem. Zanim usuniesz konto, nadaj rolę admina innej osobie.`;
  },
};

// ACC-06, D-093
export const DeleteAccountSection = ({ displayName }: { displayName: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  const deleteAccount = useDeleteAccount();
  const navigate = useNavigate();

  return (
    <div className="flex border-t border-border pt-5">
      <Button
        type="button"
        variant="ghost"
        className="text-error-text"
        onClick={() => setIsOpen(true)}
      >
        <Trash2 aria-hidden />
        <Trans>Usuń konto</Trans>
      </Button>
      {isOpen && (
        <DeleteAccountSheet
          title={t`Usunąć konto?`}
          consequences={[
            t`Twój profil, kluby i dostępność znikną.`,
            t`Umówione gry i zaproszenia zostaną odwołane.`,
            t`Twoje wiadomości zostaną usunięte.`,
            t`Historia gier i oceny zostaną u innych graczy, bez Twoich danych.`,
          ]}
          note={t`Tego nie da się cofnąć.`}
          displayName={displayName}
          isPending={deleteAccount.isPending}
          failure={inlineFailure(deleteAccount.error, FAILURE.deleteAccount, DELETE_ERRORS)}
          onConfirm={(typedName) =>
            deleteAccount.mutate(typedName, {
              onSuccess: () => void navigate({ to: "/account-deleted", replace: true }),
            })
          }
          onClose={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};
