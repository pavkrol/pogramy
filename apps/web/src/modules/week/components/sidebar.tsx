import { CalendarClock, CalendarDays, LogOut, Search, UserRoundPlus, Users } from "lucide-react";
import { useState } from "react";

import { ThemeToggle } from "@/shared/components/theme-toggle";
import { Wordmark } from "@/shared/components/wordmark";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { Avatar } from "./avatar";

// Placeholders until the screens exist: they only switch the highlighted item.
const NAV_ITEMS = [
  { id: "week", label: "Twój tydzień", icon: CalendarDays },
  { id: "find-player", label: "Szukam gracza", icon: Search },
  { id: "availability", label: "Dostępność", icon: CalendarClock },
  { id: "club-players", label: "Gracze w klubie", icon: Users },
  { id: "friends", label: "Znajomi", icon: UserRoundPlus },
] as const;

type NavItemId = (typeof NAV_ITEMS)[number]["id"];

interface SidebarProps {
  name: string;
  email: string;
  onSignOut: () => void;
}

export const Sidebar = ({ name, email, onSignOut }: SidebarProps) => {
  const [active, setActive] = useState<NavItemId>("week");

  return (
    <aside className="flex h-full w-62 shrink-0 flex-col gap-7 rounded-xl bg-nav px-4 pt-7 pb-4 shadow-float">
      <Wordmark className="px-2" />
      <nav className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            variant="ghost"
            aria-current={id === active ? "page" : undefined}
            className={cn(
              "justify-start",
              id === active ? "bg-selected" : "font-semibold text-muted-foreground",
            )}
            onClick={() => setActive(id)}
          >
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
        <Button variant="ghost" className="justify-start" onClick={onSignOut}>
          <LogOut className="size-4.5" aria-hidden />
          Wyloguj się
        </Button>
      </div>
    </aside>
  );
};
