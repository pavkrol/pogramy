import { Menu } from "@base-ui/react/menu";
import { Link } from "@tanstack/react-router";
import { CalendarClock, ChevronRight, LogOut } from "lucide-react";
import type { ReactNode } from "react";

import { ThemeIcon } from "@/shared/components/theme-toggle";
import { useTheme } from "@/shared/hooks/use-theme";
import { cn } from "@/shared/lib/utils";

import { Avatar } from "./avatar";

const ITEM_CLASS_NAME =
  "flex h-control-md items-center gap-2.5 rounded-full px-4 text-body-sm font-bold outline-none data-highlighted:bg-selected";

interface AccountMenuProps {
  onSignOut: () => void;
  className?: string;
}

export const AccountMenu = ({ onSignOut, className }: AccountMenuProps) => {
  const { theme, label, toggle } = useTheme();

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label="Menu konta"
        className={cn(
          "flex size-icon-button shrink-0 rounded-full shadow-card outline-none focus-visible:ring-2 focus-visible:ring-ring",
          className,
        )}
      >
        <Avatar className="size-full" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={8} className="z-40">
          <Menu.Popup className="min-w-48 rounded-lg bg-popover p-1.5 text-popover-foreground shadow-float outline-none">
            <Menu.Item onClick={toggle} className={ITEM_CLASS_NAME}>
              <ThemeIcon theme={theme} className="size-4.5" />
              {label}
            </Menu.Item>
            <Menu.Item onClick={onSignOut} className={ITEM_CLASS_NAME}>
              <LogOut className="size-4.5" aria-hidden />
              Wyloguj się
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
};

// Phones and tablets: the menu stays at the top while the page scrolls under it.
export const PinnedAccountMenu = ({ onSignOut, className }: AccountMenuProps) => (
  <div className="pointer-events-none fixed inset-x-0 top-0 z-30">
    <div className={cn("mx-auto flex w-full max-w-140 justify-end px-5 md:px-0", className)}>
      <AccountMenu onSignOut={onSignOut} className="pointer-events-auto size-11" />
    </div>
  </div>
);

const NAV_ITEM_CLASS_NAME =
  "flex min-h-13 items-center gap-3.5 rounded-md px-1 text-body font-bold outline-none data-highlighted:bg-selected";

const ItemIcon = ({ children }: { children: ReactNode }) => (
  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-selected">
    {children}
  </span>
);

const Separator = () => <span aria-hidden className="ml-13.5 h-px bg-border" />;

interface NavAccountMenuProps {
  name: string;
  email: string;
  isActive: boolean;
  onSignOut: () => void;
  className: string;
}

// D-084: „Ty” in the bottom navigation; the menu opens above it.
export const NavAccountMenu = ({
  name,
  email,
  isActive,
  onSignOut,
  className,
}: NavAccountMenuProps) => {
  const { theme, label, toggle } = useTheme();

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-current={isActive ? "page" : undefined}
        className={cn(className, isActive ? "bg-secondary font-bold" : "text-muted-foreground")}
      >
        <Avatar className="size-6" />
        Ty
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="top" align="end" sideOffset={24} className="z-40">
          <Menu.Popup className="flex w-65 flex-col gap-1.5 rounded-lg bg-popover p-3.5 text-popover-foreground shadow-float outline-none">
            <div className="flex items-center gap-3 border-b border-border px-1 pt-0.5 pb-2.5">
              <Avatar className="size-12" />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-body-lg font-extrabold">{name}</span>
                <span className="truncate text-body-sm text-muted-foreground">{email}</span>
              </span>
            </div>
            <Menu.Item render={<Link to="/availability" />} className={NAV_ITEM_CLASS_NAME}>
              <ItemIcon>
                <CalendarClock className="size-5" aria-hidden />
              </ItemIcon>
              <span className="flex-1">Dostępność</span>
              <ChevronRight className="size-4.5 text-muted-foreground" aria-hidden />
            </Menu.Item>
            <Separator />
            <Menu.Item onClick={toggle} className={NAV_ITEM_CLASS_NAME}>
              <ItemIcon>
                <ThemeIcon theme={theme} className="size-5" />
              </ItemIcon>
              {label}
            </Menu.Item>
            <Separator />
            <Menu.Item onClick={onSignOut} className={NAV_ITEM_CLASS_NAME}>
              <ItemIcon>
                <LogOut className="size-5" aria-hidden />
              </ItemIcon>
              Wyloguj się
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
};
