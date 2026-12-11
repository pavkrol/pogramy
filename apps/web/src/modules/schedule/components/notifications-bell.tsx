import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { Fragment, useState } from "react";

import { useMarkNotificationsRead } from "@/api/notifications/mutations";
import { notificationsQuery } from "@/api/notifications/queries";
import { NewDot } from "@/shared/components/new-dot";
import { NotificationRow } from "@/shared/components/notification-row";
import { ErrorState } from "@/shared/ui/error-state";
import { PanelPopover } from "@/shared/ui/popover";
import { Skeleton } from "@/shared/ui/skeleton";

interface NewNotificationsProps {
  playerId: string;
  onOpen: () => void;
}

// D-096: only the unread ones; opening one marks it as read and goes where the full list would.
const NewNotifications = ({ playerId, onOpen }: NewNotificationsProps) => {
  const list = useQuery(notificationsQuery(playerId));
  const markRead = useMarkNotificationsRead();
  const unread = list.data?.filter((notification) => !notification.isRead) ?? [];

  if (list.isPending) {
    return (
      <div className="flex flex-col gap-3 px-4 pt-1.5 pb-4">
        <Skeleton className="h-11 w-full rounded-lg" />
        <Skeleton className="h-11 w-full rounded-lg" />
      </div>
    );
  }
  if (list.data === undefined) {
    return (
      <ErrorState
        className="px-4 pt-2 pb-5"
        message={t`Nie udało się wczytać powiadomień.`}
        isRetrying={list.isFetching}
        onRetry={() => void list.refetch()}
      />
    );
  }
  if (unread.length === 0) {
    return (
      <p className="px-4 pb-4 text-body-sm text-muted-foreground">
        <Trans>Brak nowych powiadomień.</Trans>
      </p>
    );
  }
  return (
    <nav aria-label={t`Nowe powiadomienia`} className="flex flex-col pb-1.5">
      {unread.map((notification, index) => (
        <Fragment key={notification.id}>
          {index > 0 && <span aria-hidden className="ml-18 h-px bg-border" />}
          <NotificationRow
            notification={notification}
            onOpen={() => {
              markRead.mutate([notification.id]);
              // A target on „Start” does not navigate away, so the panel closes itself.
              onOpen();
            }}
          />
        </Fragment>
      ))}
    </nav>
  );
};

interface NotificationsBellProps {
  playerId: string;
  hasUnread: boolean;
}

// D-096: phones and tablets; the desktop has „Powiadomienia” in the sidebar.
export const NotificationsBell = ({ playerId, hasUnread }: NotificationsBellProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <PanelPopover
      open={isOpen}
      onOpenChange={setIsOpen}
      title={t`Nowe powiadomienia`}
      trigger={
        <button
          type="button"
          aria-label={t`Nowe powiadomienia`}
          className="relative flex size-11 shrink-0 items-center justify-center rounded-full bg-card shadow-card outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
        >
          <Bell className="size-5.5" aria-hidden />
          {hasUnread && (
            <NewDot label={t`Są nowe`} className="absolute top-2 right-2.5 ring-2 ring-card" />
          )}
        </button>
      }
    >
      {isOpen && <NewNotifications playerId={playerId} onOpen={() => setIsOpen(false)} />}
    </PanelPopover>
  );
};
