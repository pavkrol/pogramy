import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { CalendarClock, CalendarDays, Search, UserRound } from "lucide-react";
import type { ReactNode } from "react";

import { PinnedAccountMenu } from "@/shared/components/account-menu";
import { type AppSection, Sidebar } from "@/shared/components/sidebar";
import { useIsDesktop } from "@/shared/hooks/use-media-query";
import { cn } from "@/shared/lib/utils";
import { sessionQuery } from "@/shared/session/session";
import { useSignOut } from "@/shared/session/use-sign-out";
import { Button } from "@/shared/ui/button";

const NAV_ITEM =
  "flex h-14 w-21 flex-col items-center justify-center gap-0.5 rounded-full text-tab-label outline-none focus-visible:ring-2 focus-visible:ring-ring";

// D-067: it floats above the bottom edge, so iOS Safari keeps its own bar see-through.
const BottomNav = ({ active }: { active: AppSection }) => (
  <div className="pointer-events-none fixed inset-x-0 bottom-6.5 z-30">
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
          <CalendarDays className="size-5.5" aria-hidden />
          Terminarz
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
        {/* Enabled with the profile screen. */}
        <button type="button" disabled className={cn(NAV_ITEM, "text-muted-foreground opacity-40")}>
          <UserRound className="size-5.5" aria-hidden />
          Profil
        </button>
      </nav>
      {/* Enabled with the player search. */}
      <Button
        aria-label="Szukam gracza"
        disabled
        className="pointer-events-auto size-fab shadow-float"
      >
        <Search className="size-6.5" aria-hidden strokeWidth={2.4} />
      </Button>
    </div>
  </div>
);

interface AppShellProps {
  active: AppSection;
  children: ReactNode;
}

export const AppShell = ({ active, children }: AppShellProps) => {
  const { data: session } = useQuery(sessionQuery);
  const signOut = useSignOut();
  const navigate = useNavigate();
  const onSignOut = () =>
    signOut.mutate(undefined, { onSuccess: () => void navigate({ to: "/" }) });

  return useIsDesktop() ? (
    <div className="flex h-dvh gap-14 p-4">
      <Sidebar
        active={active}
        name={session?.user.name ?? ""}
        email={session?.user.email ?? ""}
        onSignOut={onSignOut}
      />
      <div className="flex-1 overflow-y-auto pt-8 pr-10 pb-10">{children}</div>
    </div>
  ) : (
    <>
      <PinnedAccountMenu onSignOut={onSignOut} className="pt-14" />
      <div className="mx-auto w-full max-w-140 px-5 pt-14 pb-36 md:px-0">{children}</div>
      <BottomNav active={active} />
    </>
  );
};
