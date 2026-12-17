import { useLingui } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { House, type LucideIcon, Mail, MessageSquareText, Search } from "lucide-react";
import type { ReactNode } from "react";

import { meQuery } from "@/api/me/queries";
import { NavAccountMenu } from "@/shared/components/account-menu";
import { DemoStrip } from "@/shared/components/demo-strip";
import { DemoWelcomeSheet } from "@/shared/components/demo-welcome-sheet";
import { NewDot } from "@/shared/components/new-dot";
import { type AppSection, Sidebar } from "@/shared/components/sidebar";
import { useAccountLocaleSync } from "@/shared/hooks/use-locale";
import { cn } from "@/shared/lib/utils";
import { sessionQuery } from "@/shared/session/session";
import { useSignOutToStart } from "@/shared/session/use-sign-out";

const NAV_ITEM =
  "flex h-13.5 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-tab-label whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring";

interface NavItemProps {
  to: "/" | "/invitations" | "/messages";
  label: string;
  icon: LucideIcon;
  isActive: boolean;
  dotLabel?: string;
}

const NavItem = ({ to, label, icon: Icon, isActive, dotLabel }: NavItemProps) => (
  <Link
    to={to}
    aria-current={isActive ? "page" : undefined}
    className={cn(NAV_ITEM, isActive ? "bg-secondary font-bold" : "text-muted-foreground")}
  >
    <span className="relative">
      <Icon className="size-5.5" aria-hidden />
      {dotLabel && (
        <NewDot label={dotLabel} className="absolute -top-0.5 -right-1 ring-2 ring-nav" />
      )}
    </span>
    {label}
  </Link>
);

// The screens reached from „Ty”.
const ACCOUNT_SECTIONS: AppSection[] = [
  "availability",
  "profile",
  "friends",
  "notifications",
  "settings",
];

interface BottomNavProps {
  active: AppSection;
  name: string;
  email: string;
  hasNewInvitations: boolean;
  hasScheduleUpdates: boolean;
  hasUnreadMessages: boolean;
  hasUnreadNotifications: boolean;
  hasFriendRequests: boolean;
  photoUrl?: string;
  onSignOut: () => void;
}

// D-067, D-084: it floats above the bottom edge; „Szukaj” is the round button in the middle.
const BottomNav = ({
  active,
  name,
  email,
  hasNewInvitations,
  hasScheduleUpdates,
  hasUnreadMessages,
  hasUnreadNotifications,
  hasFriendRequests,
  photoUrl,
  onSignOut,
}: BottomNavProps) => {
  const { t } = useLingui();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6.5 z-30 lg:hidden">
      <div className="mx-auto w-full max-w-140 px-4 md:max-w-110 md:px-0">
        <nav
          aria-label={t`Główna nawigacja`}
          className="pointer-events-auto flex h-16 items-center gap-0.5 rounded-full bg-nav p-1.25 shadow-float"
        >
          <NavItem
            to="/"
            label={t`Start`}
            icon={House}
            isActive={active === "start"}
            dotLabel={hasScheduleUpdates ? t`Zmiany w grach` : undefined}
          />
          <NavItem
            to="/invitations"
            label={t`Zaproszenia`}
            icon={Mail}
            isActive={active === "invitations"}
            dotLabel={hasNewInvitations ? t`Nowe zaproszenia` : undefined}
          />
          <Link
            to="/search"
            aria-label={t`Szukam gracza`}
            aria-current={active === "search" ? "page" : undefined}
            className="flex min-w-0 flex-1 justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex size-17.5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-float ring-4 ring-nav">
              <Search className="size-7" aria-hidden strokeWidth={2.4} />
            </span>
          </Link>
          <NavItem
            to="/messages"
            label={t`Wiadomości`}
            icon={MessageSquareText}
            isActive={active === "messages"}
            dotLabel={hasUnreadMessages ? t`Nieprzeczytane wiadomości` : undefined}
          />
          <NavAccountMenu
            name={name}
            email={email}
            isActive={ACCOUNT_SECTIONS.includes(active)}
            hasUnreadNotifications={hasUnreadNotifications}
            hasFriendRequests={hasFriendRequests}
            photoUrl={photoUrl}
            onSignOut={onSignOut}
            className={NAV_ITEM}
          />
        </nav>
      </div>
    </div>
  );
};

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
  const hasUnreadNotifications = me?.hasUnreadNotifications ?? false;
  const hasFriendRequests = me?.hasFriendRequests ?? false;
  const photoUrl = me?.profile.photo?.thumbnailUrl;
  useAccountLocaleSync(me?.id, me?.locale);
  const adminAlerts = me?.adminAlerts;
  const hasAdminAlerts =
    adminAlerts !== null &&
    adminAlerts !== undefined &&
    adminAlerts.openReports + adminAlerts.pendingClubSuggestions + adminAlerts.pendingPhotos > 0;
  const onSignOut = useSignOutToStart();

  return (
    <div className="lg:flex lg:h-dvh lg:gap-10">
      <div className="hidden lg:flex">
        <Sidebar
          active={active}
          name={session?.user.name ?? ""}
          email={session?.user.email ?? ""}
          photoUrl={photoUrl}
          hasNewInvitations={hasNewInvitations}
          hasScheduleUpdates={hasScheduleUpdates}
          hasUnreadMessages={hasUnreadMessages}
          hasUnreadNotifications={hasUnreadNotifications}
          hasFriendRequests={hasFriendRequests}
          isAdmin={me?.role === "ADMIN"}
          hasAdminAlerts={hasAdminAlerts}
          onSignOut={onSignOut}
        />
      </div>
      <div
        className={cn(
          "w-full lg:min-w-0 lg:flex-1",
          isFullScreen
            ? "h-dvh lg:pr-8"
            : "mx-auto max-w-140 px-5 pt-6 pb-36 md:px-0 lg:mx-0 lg:max-w-none lg:overflow-y-auto lg:pt-10 lg:pr-8 lg:pb-10",
        )}
      >
        {me?.isDemo && !isFullScreen && <DemoStrip />}
        {children}
      </div>
      {me?.isDemo && <DemoWelcomeSheet />}
      {!isFullScreen && (
        <BottomNav
          active={active}
          name={session?.user.name ?? ""}
          email={session?.user.email ?? ""}
          photoUrl={photoUrl}
          hasNewInvitations={hasNewInvitations}
          hasScheduleUpdates={hasScheduleUpdates}
          hasUnreadMessages={hasUnreadMessages}
          hasUnreadNotifications={hasUnreadNotifications}
          hasFriendRequests={hasFriendRequests}
          onSignOut={onSignOut}
        />
      )}
    </div>
  );
};
