import { Menu } from "@base-ui/react/menu";
import { LogOut } from "lucide-react";

import { cn } from "@/shared/lib/utils";

import { initials } from "../initials";

interface AccountMenuProps {
  name: string;
  onSignOut: () => void;
  className?: string;
}

export const AccountMenu = ({ name, onSignOut, className }: AccountMenuProps) => (
  <Menu.Root>
    <Menu.Trigger
      aria-label="Profil i wylogowanie"
      className={cn(
        "flex size-icon-button shrink-0 items-center justify-center rounded-full bg-card text-button font-extrabold text-secondary-foreground shadow-card outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      {initials(name)}
    </Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner align="end" sideOffset={8}>
        <Menu.Popup className="min-w-48 rounded-lg bg-popover p-1.5 text-popover-foreground shadow-float outline-none">
          <Menu.Item
            onClick={onSignOut}
            className="flex h-control-md cursor-default items-center gap-2.5 rounded-full px-4 text-body-sm font-bold outline-none data-highlighted:bg-selected"
          >
            <LogOut className="size-4.5" aria-hidden />
            Wyloguj się
          </Menu.Item>
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
);
