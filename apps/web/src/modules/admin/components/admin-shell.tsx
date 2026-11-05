import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Monitor } from "lucide-react";
import type { ReactNode } from "react";

import { meQuery } from "@/api/me/queries";
import { AppShell } from "@/shared/components/app-shell";
import { cn } from "@/shared/lib/utils";

const TABS = [
  { to: "/admin/reports", label: "Zgłoszenia" },
  { to: "/admin/players", label: "Gracze" },
  { to: "/admin/clubs", label: "Kluby" },
  { to: "/admin/admins", label: "Admini" },
  { to: "/admin/log", label: "Dziennik" },
] as const;

export type AdminTab = (typeof TABS)[number]["to"];

const Count = ({ value }: { value: number }) => (
  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-warning-subtle px-1.5 text-caption font-extrabold text-warning-text">
    {value}
  </span>
);

interface AdminShellProps {
  // Table pages fill the window: the table scrolls inside, filters and pages stay in view.
  isTable?: boolean;
  children: ReactNode;
}

// D-087: desktop only; narrower screens get one sentence.
export const AdminShell = ({ isTable = false, children }: AdminShellProps) => (
  <AppShell active="admin">
    <div className="flex flex-col items-center gap-3.5 py-40 text-center lg:hidden">
      <span className="flex size-16 items-center justify-center rounded-full bg-selected text-primary">
        <Monitor aria-hidden className="size-7" />
      </span>
      <p className="text-body-lg">Panel admina nie jest dostępny na urządzeniach mobilnych.</p>
    </div>
    <main className={cn("hidden flex-col gap-5 lg:flex", isTable && "lg:h-full")}>{children}</main>
  </AppShell>
);

interface AdminHeaderProps {
  viewerId: string;
  tab: AdminTab;
  action?: ReactNode;
}

export const AdminHeader = ({ viewerId, tab, action }: AdminHeaderProps) => {
  const { data: me } = useQuery(meQuery(viewerId));
  const counts: Partial<Record<AdminTab, number>> = {
    "/admin/reports": me?.adminAlerts?.openReports ?? 0,
    "/admin/clubs": me?.adminAlerts?.pendingClubSuggestions ?? 0,
  };
  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-title-1">Admin</h1>
        {action}
      </div>
      <nav
        aria-label="Sekcje panelu"
        className="flex gap-1 self-start rounded-full bg-selected p-1.25"
      >
        {TABS.map(({ to, label }) => {
          const count = counts[to] ?? 0;
          return (
            <Link
              key={to}
              to={to}
              aria-current={to === tab ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-2 rounded-full px-5 text-button outline-none focus-visible:ring-2 focus-visible:ring-ring",
                to === tab ? "bg-card font-extrabold shadow-card" : "text-muted-foreground",
              )}
            >
              {label}
              {count > 0 && <Count value={count} />}
            </Link>
          );
        })}
      </nav>
    </>
  );
};
