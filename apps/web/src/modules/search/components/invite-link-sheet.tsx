import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";
import { Copy, RefreshCw, Share2 } from "lucide-react";
import { useState } from "react";

import { useRegenerateReferralLink } from "@/api/referrals/mutations";
import { referralLinkQuery } from "@/api/referrals/queries";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { showToast } from "@/shared/lib/toasts";
import { Button } from "@/shared/ui/button";
import { ErrorState } from "@/shared/ui/error-state";
import { Skeleton } from "@/shared/ui/skeleton";

interface InviteLinkSheetProps {
  playerId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// REF-01, REF-02, D-103: one permanent link; a new one stops the previous.
export const InviteLinkSheet = ({ playerId, open, onOpenChange }: InviteLinkSheetProps) => {
  const link = useQuery({ ...referralLinkQuery(playerId), enabled: open });
  const regenerate = useRegenerateReferralLink(playerId);
  const [isConfirming, setIsConfirming] = useState(false);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const url = link.data?.url;

  const share = (shared: string) =>
    void navigator
      .share({ text: t`Dołącz do mnie w Pogramy, znajdziemy razem graczy do padla: ${shared}` })
      .catch(() => undefined);

  const copy = (copied: string) =>
    void navigator.clipboard.writeText(copied).then(
      () => showToast({ tone: "success", title: t`Link skopiowany` }),
      () => showToast({ tone: "error", title: t`Nie udało się skopiować linku` }),
    );

  return (
    <SheetDialog
      open={open}
      onOpenChange={(isOpen) => {
        setIsConfirming(false);
        onOpenChange(isOpen);
      }}
      title={isConfirming ? t`Utworzyć nowy link?` : t`Zaproś do aplikacji`}
    >
      {isConfirming ? (
        <div className="flex flex-col gap-5">
          <p className="text-body">
            <Trans>Poprzedni link przestanie działać.</Trans>
          </p>
          <div className="flex flex-col gap-1">
            <Button
              variant="destructive"
              size="lg"
              disabled={regenerate.isPending}
              onClick={() =>
                regenerate.mutate(undefined, {
                  onSuccess: () => {
                    setIsConfirming(false);
                    showToast({ tone: "success", title: t`Nowy link utworzony` });
                  },
                })
              }
            >
              <Trans>Utwórz nowy link</Trans>
            </Button>
            <Button variant="ghost" size="lg" onClick={() => setIsConfirming(false)}>
              <Trans>Anuluj</Trans>
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {link.isPending && (
            <div
              role="status"
              aria-label={t`Wczytywanie`}
              className="flex flex-col gap-3 rounded-lg bg-card p-4 shadow-card"
            >
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-control-md w-full" />
            </div>
          )}
          {link.isError && link.data === undefined && (
            <ErrorState
              message={t`Nie udało się wczytać linku.`}
              isRetrying={link.isFetching}
              onRetry={() => void link.refetch()}
              className="rounded-lg bg-card px-6 py-7 shadow-card"
            />
          )}
          {url !== undefined && (
            <>
              <div className="flex flex-col gap-3 rounded-lg bg-card p-4 shadow-card">
                <span className="truncate text-body font-bold">{url}</span>
                <div className="flex gap-2">
                  {canShare && (
                    <Button className="flex-1" onClick={() => share(url)}>
                      <Share2 aria-hidden />
                      <Trans>Udostępnij</Trans>
                    </Button>
                  )}
                  <Button variant="outline" className="flex-1" onClick={() => copy(url)}>
                    <Copy aria-hidden />
                    <Trans>Kopiuj link</Trans>
                  </Button>
                </div>
              </div>
              <Button variant="ghost" size="lg" onClick={() => setIsConfirming(true)}>
                <RefreshCw className="size-4.5" aria-hidden />
                <Trans>Utwórz nowy link</Trans>
              </Button>
            </>
          )}
        </div>
      )}
    </SheetDialog>
  );
};
