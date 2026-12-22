import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";
import { Monitor } from "lucide-react";
import type { ReactNode } from "react";

import { meQuery } from "@/api/me/queries";
import { AppShell } from "@/shared/components/app-shell";
import { cn } from "@/shared/lib/utils";
import { TabLinks } from "@/shared/ui/tabs";

const TABS = [
  {
    to: "/admin/reports",
    get label() {
      return t`Zgłoszenia`;
    },
  },
  {
    to: "/admin/content",
    get label() {
      return t`Treści`;
    },
  },
  {
    to: "/admin/players",
    get label() {
      return t`Gracze`;
    },
  },
  {
    to: "/admin/clubs",
    get label() {
      return t`Kluby`;
    },
  },
  {
    to: "/admin/admins",
    get label() {
      return t`Admini`;
    },
  },
  {
    to: "/admin/log",
    get label() {
      return t`Dziennik`;
    },
  },
  {
    to: "/admin/demo",
    get label() {
      return t`Demo`;
    },
  },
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
      <p className="text-body-lg">
        <Trans>Panel admina nie jest dostępny na urządzeniach mobilnych.</Trans>
      </p>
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
    "/admin/content":
      (me?.adminAlerts?.pendingPhotos ?? 0) + (me?.adminAlerts?.descriptionsToReview ?? 0),
  };
  return (
    <div className="flex shrink-0 flex-col gap-5">
      <div className="flex h-11 items-center justify-between">
        <h1 className="text-title-1">
          <Trans>Admin</Trans>
        </h1>
        {action}
      </div>
      <TabLinks
        label={t`Sekcje panelu`}
        current={tab}
        links={TABS.map(({ to, label }) => {
          const count = counts[to] ?? 0;
          return { to, text: label, badge: count > 0 && <Count value={count} /> };
        })}
      />
    </div>
  );
};

interface AdminToolbarProps {
  filters?: ReactNode;
  search?: ReactNode;
}

// Every section keeps the same row, also empty, so the tabs and the table stay in place.
export const AdminToolbar = ({ filters, search }: AdminToolbarProps) => (
  <div className="flex h-12 shrink-0 items-center justify-between gap-4">
    {filters}
    <div className="ml-auto">{search}</div>
  </div>
);
