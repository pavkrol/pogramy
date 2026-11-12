import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Check, ChevronLeft } from "lucide-react";
import { Fragment } from "react";

import { useMarkNotificationsRead } from "@/api/notifications/mutations";
import { notificationsQuery } from "@/api/notifications/queries";
import { AppShell } from "@/shared/components/app-shell";
import { NotificationRow } from "@/shared/components/notification-row";
import { Button, buttonVariants } from "@/shared/ui/button";

// D-096: what happened in the last 30 days; opening an entry marks it as read.
export const NotificationsPage = ({ playerId }: { playerId: string }) => {
  const { data: notifications } = useSuspenseQuery(notificationsQuery(playerId));
  const markRead = useMarkNotificationsRead();
  const hasUnread = notifications.some((notification) => !notification.isRead);
  const markAllRead = () => markRead.mutate(undefined);

  return (
    <AppShell active="notifications">
      <main className="flex w-full flex-col gap-5 lg:max-w-160 lg:gap-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              to="/"
              aria-label="Wróć"
              className={buttonVariants({
                variant: "ghost",
                size: "icon",
                className: "-ml-2.5 lg:hidden",
              })}
            >
              <ChevronLeft className="size-6" aria-hidden />
            </Link>
            <h1 className="text-title-1">Powiadomienia</h1>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Oznacz jako przeczytane"
            className="-mr-2.5 md:hidden"
            disabled={!hasUnread || markRead.isPending}
            onClick={markAllRead}
          >
            <Check className="size-5.5" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            className="hidden md:inline-flex"
            disabled={!hasUnread || markRead.isPending}
            onClick={markAllRead}
          >
            <Check aria-hidden />
            Oznacz jako przeczytane
          </Button>
        </div>
        {notifications.length === 0 ? (
          <p className="rounded-lg border-2 border-dashed border-border p-6 text-center text-body text-muted-foreground">
            Nie masz powiadomień.
          </p>
        ) : (
          <nav
            aria-label="Powiadomienia"
            className="flex flex-col overflow-hidden rounded-lg bg-card shadow-card"
          >
            {notifications.map((notification, index) => (
              <Fragment key={notification.id}>
                {index > 0 && <span aria-hidden className="ml-18 h-px bg-border" />}
                <NotificationRow
                  notification={notification}
                  onOpen={() => {
                    if (!notification.isRead) {
                      markRead.mutate([notification.id]);
                    }
                  }}
                />
              </Fragment>
            ))}
          </nav>
        )}
      </main>
    </AppShell>
  );
};
