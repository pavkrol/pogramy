import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { CalendarClock, CalendarDays, Search, UserRound } from "lucide-react";
import type { ReactNode } from "react";

import { PinnedAccountMenu } from "@/shared/components/account-menu";
import { type AppSection, Sidebar } from "@/shared/components/sidebar";
import { cn } from "@/shared/lib/utils";
import { sessionQuery } from "@/shared/session/session";
import { useSignOut } from "@/shared/session/use-sign-out";
import { buttonVariants } from "@/shared/ui/button";

const NAV_ITEM =
  "flex h-14 w-21 flex-col items-center justify-center gap-0.5 rounded-full text-tab-label outline-none focus-visible:ring-2 focus-visible:ring-ring";

// D-067: it floats above the bottom edge, so iOS Safari keeps its own bar see-through.
const BottomNav = ({ active }: { active: AppSection }) => (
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
}

export const AppShell = ({ active, children }: AppShellProps) => {
  const { data: session } = useQuery(sessionQuery);
  const signOut = useSignOut();
  const navigate = useNavigate();
  const onSignOut = () =>
    signOut.mutate(undefined, { onSuccess: () => void navigate({ to: "/" }) });

  return (
    <div className="lg:flex lg:h-dvh lg:gap-14 lg:p-4">
      <div className="hidden lg:flex">
        <Sidebar
          active={active}
          name={session?.user.name ?? ""}
          email={session?.user.email ?? ""}
          onSignOut={onSignOut}
        />
      </div>
      <PinnedAccountMenu onSignOut={onSignOut} className="pt-14 lg:hidden" />
      <div className="mx-auto w-full max-w-140 px-5 pt-14 pb-36 md:px-0 lg:mx-0 lg:max-w-none lg:flex-1 lg:overflow-y-auto lg:pt-8 lg:pr-10 lg:pb-10">
        {children}
      </div>
      <BottomNav active={active} />
    </div>
  );
};
