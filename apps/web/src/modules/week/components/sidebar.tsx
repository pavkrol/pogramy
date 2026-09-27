import { LogOut } from "lucide-react";

import { Wordmark } from "@/shared/components/wordmark";
import { Button } from "@/shared/ui/button";

import { initials } from "../initials";

interface SidebarProps {
  name: string;
  email: string;
  onSignOut: () => void;
}

export const Sidebar = ({ name, email, onSignOut }: SidebarProps) => (
  <aside className="flex h-full w-62 shrink-0 flex-col gap-7 rounded-xl bg-nav px-4 pt-7 pb-4 shadow-float">
    <Wordmark className="px-2" />
    <div className="mt-auto flex flex-col gap-2 border-t border-border pt-4">
      <div className="flex items-center gap-2.5 px-2">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-body-sm font-bold text-secondary-foreground"
        >
          {initials(name)}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-button">{name}</span>
          <span className="truncate text-caption text-muted-foreground">{email}</span>
        </span>
      </div>
      <Button variant="ghost" className="justify-start" onClick={onSignOut}>
        <LogOut className="size-4.5" aria-hidden />
        Wyloguj się
      </Button>
    </div>
  </aside>
);
