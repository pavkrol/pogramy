import { Link } from "@tanstack/react-router";
import { CalendarClock, CalendarDays, LogOut, Search, UserRoundPlus, Users } from "lucide-react";

import { Avatar } from "@/shared/components/avatar";
import { ThemeToggle } from "@/shared/components/theme-toggle";
import { Wordmark } from "@/shared/components/wordmark";
import { cn } from "@/shared/lib/utils";
import { Button, buttonVariants } from "@/shared/ui/button";

export type AppSection = "schedule" | "availability";

const LINKS = [
  { id: "schedule", label: "Terminarz", icon: CalendarDays, to: "/" },
  { id: "availability", label: "Dostępność", icon: CalendarClock, to: "/availability" },
] as const;

// Disabled until their screens exist.
const UPCOMING = [
  { label: "Szukam gracza", icon: Search },
  { label: "Gracze w klubie", icon: Users },
  { label: "Znajomi", icon: UserRoundPlus },
];

interface SidebarProps {
  active: AppSection;
  name: string;
  email: string;
  onSignOut: () => void;
}

export const Sidebar = ({ active, name, email, onSignOut }: SidebarProps) => (
  <aside className="flex h-full w-62 shrink-0 flex-col gap-7 rounded-xl bg-nav px-4 pt-7 pb-4 shadow-float">
    <Wordmark className="px-2" />
    <nav aria-label="Główna nawigacja" className="flex flex-col gap-1">
      {LINKS.map(({ id, label, icon: Icon, to }) => (
        <Link
          key={id}
          to={to}
          aria-current={id === active ? "page" : undefined}
          className={cn(
            buttonVariants({ variant: "nav" }),
            id === active ? "bg-selected" : "font-semibold text-muted-foreground",
          )}
        >
          <Icon className="size-4.5" aria-hidden />
          {label}
        </Link>
      ))}
      {UPCOMING.map(({ label, icon: Icon }) => (
        <Button key={label} variant="nav" className="font-semibold text-muted-foreground" disabled>
          <Icon className="size-4.5" aria-hidden />
          {label}
        </Button>
      ))}
    </nav>
    <div className="mt-auto flex flex-col gap-2 border-t border-border pt-4">
      <div className="flex items-center gap-2.5 px-2">
        <Avatar className="size-10" />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-button">{name}</span>
          <span className="truncate text-caption text-muted-foreground">{email}</span>
        </span>
      </div>
      <ThemeToggle labelled />
      <Button variant="nav" onClick={onSignOut}>
        <LogOut className="size-4.5" aria-hidden />
        Wyloguj się
      </Button>
    </div>
  </aside>
);
