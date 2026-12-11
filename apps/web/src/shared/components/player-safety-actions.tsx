import { Menu } from "@base-ui/react/menu";
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { Ban, Ellipsis, Flag, type LucideIcon, UserRoundCheck } from "lucide-react";
import { Fragment, useState } from "react";

import { FAILURE, failureMessage } from "@/api/errors";
import { isUnhandledFailure } from "@/api/failures";
import { useUnblockPlayer } from "@/api/safety/mutations";
import { BlockSheet } from "@/shared/components/block-sheet";
import { MenuItem, MenuItemIcon, MenuSeparator } from "@/shared/components/menu-items";
import { ReportSheet } from "@/shared/components/report-sheet";
import { showToast } from "@/shared/lib/toasts";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

interface PlayerSafetyActionsProps {
  player: { id: string; displayName: string; isBlockedByMe: boolean };
  // Phones and tablets get the „⋯” menu; desktop has room for the buttons (D-086).
  variant: "menu" | "buttons";
  isFromConversation: boolean;
  className?: string;
}

interface Action {
  label: string;
  icon: LucideIcon;
  run: () => void;
}

// SEC-01, D-086: relationships and cancelled invitations stay as they are after unblocking.
const useUnblock = (playerId: string) => {
  const unblock = useUnblockPlayer();
  return {
    isPending: unblock.isPending,
    unblockPlayer: () =>
      unblock.mutate(playerId, {
        onSuccess: () => showToast({ tone: "success", title: t`Gracz odblokowany` }),
        onError: (error) => {
          if (!isUnhandledFailure(error)) {
            showToast({ tone: "error", title: failureMessage(error, FAILURE.unblock) });
          }
        },
      }),
  };
};

export const UnblockButton = ({ playerId }: { playerId: string }) => {
  const { unblockPlayer, isPending } = useUnblock(playerId);
  return (
    <Button variant="secondary" disabled={isPending} onClick={unblockPlayer}>
      <Trans>Odblokuj</Trans>
    </Button>
  );
};

// SEC-01, SEC-02, MSG-04
export const PlayerSafetyActions = ({
  player,
  variant,
  isFromConversation,
  className,
}: PlayerSafetyActionsProps) => {
  const [openSheet, setOpenSheet] = useState<"block" | "report" | null>(null);
  const { unblockPlayer, isPending } = useUnblock(player.id);
  const closeSheet = () => setOpenSheet(null);

  const actions: Action[] = [
    player.isBlockedByMe
      ? { label: t`Odblokuj`, icon: UserRoundCheck, run: unblockPlayer }
      : { label: t`Zablokuj`, icon: Ban, run: () => setOpenSheet("block") },
    { label: t`Zgłoś`, icon: Flag, run: () => setOpenSheet("report") },
  ];

  return (
    <>
      {variant === "menu" ? (
        <Menu.Root>
          <Menu.Trigger
            aria-label={t`Więcej`}
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-full bg-card shadow-card outline-none focus-visible:ring-2 focus-visible:ring-ring",
              className,
            )}
          >
            <Ellipsis className="size-5.5" aria-hidden />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner side="bottom" align="end" sideOffset={8} className="z-40">
              <Menu.Popup className="flex w-60 flex-col gap-1 rounded-lg bg-popover px-3.5 py-2.5 text-popover-foreground shadow-float outline-none">
                {actions.map(({ label, icon: Icon, run }, index) => (
                  <Fragment key={label}>
                    {index > 0 && <MenuSeparator />}
                    <MenuItem onClick={run} disabled={isPending}>
                      <MenuItemIcon>
                        <Icon className="size-5" aria-hidden />
                      </MenuItemIcon>
                      {label}
                    </MenuItem>
                  </Fragment>
                ))}
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      ) : (
        <div className={cn("flex gap-1", className)}>
          {actions.map(({ label, icon: Icon, run }) => (
            <Button key={label} variant="ghost" disabled={isPending} onClick={run}>
              <Icon aria-hidden />
              {label}
            </Button>
          ))}
        </div>
      )}
      {openSheet === "block" && <BlockSheet player={player} onClose={closeSheet} />}
      {openSheet === "report" && (
        <ReportSheet player={player} isFromConversation={isFromConversation} onClose={closeSheet} />
      )}
    </>
  );
};
