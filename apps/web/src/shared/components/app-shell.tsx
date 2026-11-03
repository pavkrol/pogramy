import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarClock, CalendarDays, Mail, Search } from "lucide-react";
import type { ReactNode } from "react";

import { meQuery } from "@/api/me/queries";
import { PinnedAccountMenu } from "@/shared/components/account-menu";
import { NewDot } from "@/shared/components/new-dot";
import { type AppSection, Sidebar } from "@/shared/components/sidebar";
import { cn } from "@/shared/lib/utils";
import { sessionQuery } from "@/shared/session/session";
import { useSignOutToStart } from "@/shared/session/use-sign-out";
import { buttonVariants } from "@/shared/ui/button";

const NAV_ITEM =
  "flex h-14 w-21 flex-col items-center justify-center gap-0.5 rounded-full text-tab-label outline-none focus-visible:ring-2 focus-visible:ring-ring";

interface BottomNavProps {
  active: AppSection;
  hasNewInvitations: boolean;
  hasScheduleUpdates: boolean;
}

// D-067: it floats above the bottom edge, so iOS Safari keeps its own bar see-through.
const BottomNav = ({ active, hasNewInvitations, hasScheduleUpdates }: BottomNavProps) => (
  <div className="pointer-events-none fixed inset-x-0 bottom-6.5 z-30 lg:hidden">
    <div className="mx-auto flex w-full max-w-140 items-center justify-between gap-3 px-4 md:justify-center md:gap-4 md:px-0">
      <nav
        aria-label="Główna nawigacja"
        className="pointer-events-auto flex gap-0.5 rounded-full bg-nav p-1.25 shadow-float"
      >
        <Link
          to="/"
          aria-current={active === "schedule" ? "page" : undefined}
          className={cn(
            NAV_ITEM,
            active === "schedule" ? "bg-secondary font-bold" : "text-muted-foreground",
          )}
        >
          <span className="relative">
            <CalendarDays className="size-5.5" aria-hidden />
            {hasScheduleUpdates && (
              <NewDot
                label="Zmiany w terminarzu"
                className="absolute -top-0.5 -right-1 ring-2 ring-nav"
              />
            )}
          </span>
          Terminarz
        </Link>
        <Link
          to="/invitations"
          aria-current={active === "invitations" ? "page" : undefined}
          className={cn(
            NAV_ITEM,
            active === "invitations" ? "bg-secondary font-bold" : "text-muted-foreground",
          )}
        >
          <span className="relative">
            <Mail className="size-5.5" aria-hidden />
            {hasNewInvitations && (
              <NewDot
                label="Nowe zaproszenia"
                className="absolute -top-0.5 -right-1 ring-2 ring-nav"
              />
            )}
          </span>
          Zaproszenia
        </Link>
        <Link
          to="/availability"
          aria-current={active === "availability" ? "page" : undefined}
          className={cn(
            NAV_ITEM,
            active === "availability" ? "bg-secondary font-bold" : "text-muted-foreground",
          )}
        >
          <CalendarClock className="size-5.5" aria-hidden />
          Dostępność
        </Link>
      </nav>
      <Link
        to="/search"
        aria-label="Szukam gracza"
        aria-current={active === "search" ? "page" : undefined}
        className={cn(buttonVariants(), "pointer-events-auto size-fab shadow-float")}
      >
        <Search className="size-6.5" aria-hidden strokeWidth={2.4} />
      </Link>
    </div>
  </div>
);

interface AppShellProps {
  active: AppSection;
  children: ReactNode;
  // A conversation fills the screen with its own scrolling and replaces the bottom navigation.
  isFullScreen?: boolean;
}

export const AppShell = ({ active, children, isFullScreen = false }: AppShellProps) => {
  const { data: session } = useQuery(sessionQuery);
  const { data: me } = useQuery({
    ...meQuery(session?.user.id ?? ""),
    enabled: session !== undefined && session !== null,
  });
  const hasNewInvitations = me?.hasNewInvitations ?? false;
  const hasScheduleUpdates = me?.hasScheduleUpdates ?? false;
  const hasUnreadMessages = me?.hasUnreadMessages ?? false;
  const onSignOut = useSignOutToStart();

  return (
    <div className="lg:flex lg:h-dvh lg:gap-10">
      <div className="hidden lg:flex">
        <Sidebar
          active={active}
          name={session?.user.name ?? ""}
          email={session?.user.email ?? ""}
          hasNewInvitations={hasNewInvitations}
          hasScheduleUpdates={hasScheduleUpdates}
          hasUnreadMessages={hasUnreadMessages}
          onSignOut={onSignOut}
        />
      </div>
      <PinnedAccountMenu onSignOut={onSignOut} className="pt-14 lg:hidden" />
      <div
        className={cn(
          "w-full lg:min-w-0 lg:flex-1",
          isFullScreen
            ? "h-dvh lg:pr-8"
            : "mx-auto max-w-140 px-5 pt-14 pb-36 md:px-0 lg:mx-0 lg:max-w-none lg:overflow-y-auto lg:pt-10 lg:pr-8 lg:pb-10",
        )}
      >
        {children}
      </div>
      {!isFullScreen && (
        <BottomNav
          active={active}
          hasNewInvitations={hasNewInvitations}
          hasScheduleUpdates={hasScheduleUpdates}
        />
      )}
    </div>
  );
};
