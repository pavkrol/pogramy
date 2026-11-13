import { Link } from "@tanstack/react-router";
import {
  Bell,
  CalendarClock,
  House,
  LogOut,
  Mail,
  MessageSquareText,
  Search,
  Settings,
  Shield,
  UserRound,
  UserRoundPlus,
} from "lucide-react";

import { Avatar } from "@/shared/components/avatar";
import { NewDot } from "@/shared/components/new-dot";
import { ThemeToggle } from "@/shared/components/theme-toggle";
import { Wordmark } from "@/shared/components/wordmark";
import { cn } from "@/shared/lib/utils";
import { Button, buttonVariants } from "@/shared/ui/button";

export type AppSection =
  | "start"
  | "invitations"
  | "messages"
  | "notifications"
  | "availability"
  | "search"
  | "profile"
  | "settings"
  | "admin";

const LINKS = [
  { id: "start", label: "Start", icon: House, to: "/" },
  { id: "invitations", label: "Zaproszenia", icon: Mail, to: "/invitations" },
  { id: "messages", label: "Wiadomości", icon: MessageSquareText, to: "/messages" },
  { id: "notifications", label: "Powiadomienia", icon: Bell, to: "/notifications" },
  { id: "availability", label: "Dostępność", icon: CalendarClock, to: "/availability" },
  { id: "search", label: "Szukam gracza", icon: Search, to: "/search" },
] as const;

// Disabled until their screens exist.
const UPCOMING = [{ label: "Znajomi", icon: UserRoundPlus }];

interface SidebarProps {
  active: AppSection;
  name: string;
  email: string;
  hasNewInvitations: boolean;
  hasScheduleUpdates: boolean;
  hasUnreadMessages: boolean;
  hasUnreadNotifications: boolean;
  // D-087: „Admin” only for admins, with a dot while reports or club suggestions wait.
  isAdmin: boolean;
  hasAdminAlerts: boolean;
  onSignOut: () => void;
}

export const Sidebar = ({
  active,
  name,
  email,
  hasNewInvitations,
  hasScheduleUpdates,
  hasUnreadMessages,
  hasUnreadNotifications,
  isAdmin,
  hasAdminAlerts,
  onSignOut,
}: SidebarProps) => (
  <aside className="flex h-full w-58 shrink-0 flex-col gap-7 border-r border-border bg-nav px-3.5 pt-7 pb-4">
    <Wordmark className="px-4.5" />
    <nav aria-label="Główna nawigacja" className="flex flex-col gap-1">
      {LINKS.map(({ id, label, icon: Icon, to }) => (
        <Link
          key={id}
          to={to}
          aria-current={id === active ? "page" : undefined}
          className={cn(
            buttonVariants({ variant: "nav" }),
            id === active ? "bg-secondary font-bold" : "font-semibold text-muted-foreground",
          )}
        >
          <Icon className="size-4.5" aria-hidden />
          {label}
          {id === "invitations" && hasNewInvitations && (
            <NewDot label="Nowe zaproszenia" className="ml-auto" />
          )}
          {id === "start" && hasScheduleUpdates && (
            <NewDot label="Zmiany w grach" className="ml-auto" />
          )}
          {id === "messages" && hasUnreadMessages && (
            <NewDot label="Nieprzeczytane wiadomości" className="ml-auto" />
          )}
          {id === "notifications" && hasUnreadNotifications && (
            <NewDot label="Nowe powiadomienia" className="ml-auto" />
          )}
        </Link>
      ))}
      {UPCOMING.map(({ label, icon: Icon }) => (
        <Button key={label} variant="nav" className="font-semibold text-muted-foreground" disabled>
          <Icon className="size-4.5" aria-hidden />
          {label}
        </Button>
      ))}
      {isAdmin && (
        <>
          <span aria-hidden className="mx-3 my-2 h-px bg-border" />
          <Link
            to="/admin"
            aria-current={active === "admin" ? "page" : undefined}
            className={cn(
              buttonVariants({ variant: "nav" }),
              active === "admin" ? "bg-secondary font-bold" : "font-semibold text-muted-foreground",
            )}
          >
            <Shield className="size-4.5" aria-hidden />
            Admin
            {hasAdminAlerts && <NewDot label="Nowe zgłoszenia" className="ml-auto" />}
          </Link>
        </>
      )}
    </nav>
    <div className="mt-auto flex flex-col gap-2 border-t border-border pt-4">
      <div className="flex items-center gap-2.5 px-2">
        <Avatar className="size-10" />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-button">{name}</span>
          <span className="truncate text-caption text-muted-foreground">{email}</span>
        </span>
      </div>
      <Link
        to="/profile"
        aria-current={active === "profile" ? "page" : undefined}
        className={cn(buttonVariants({ variant: "nav" }), active === "profile" && "bg-secondary")}
      >
        <UserRound className="size-4.5" aria-hidden />
        Profil
      </Link>
      <Link
        to="/settings"
        aria-current={active === "settings" ? "page" : undefined}
        className={cn(buttonVariants({ variant: "nav" }), active === "settings" && "bg-secondary")}
      >
        <Settings className="size-4.5" aria-hidden />
        Ustawienia
      </Link>
      <ThemeToggle labelled />
      <Button variant="nav" onClick={onSignOut}>
        <LogOut className="size-4.5" aria-hidden />
        Wyloguj się
      </Button>
    </div>
  </aside>
);
