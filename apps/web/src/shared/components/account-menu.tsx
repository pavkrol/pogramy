import { Menu } from "@base-ui/react/menu";
import { Trans, useLingui } from "@lingui/react/macro";
import { Link } from "@tanstack/react-router";
import {
  Bell,
  CalendarClock,
  ChevronRight,
  LogOut,
  Settings,
  UserRound,
  Users,
} from "lucide-react";

import { ThemeIcon } from "@/shared/components/theme-toggle";
import { useTheme } from "@/shared/hooks/use-theme";
import { cn } from "@/shared/lib/utils";

import { Avatar } from "./avatar";
import { MenuItem, MenuItemIcon, MenuSeparator } from "./menu-items";
import { NewDot } from "./new-dot";

const ITEM_CLASS_NAME =
  "flex h-control-md items-center gap-2.5 rounded-full px-4 text-body-sm font-bold outline-none data-highlighted:bg-selected";

interface AccountMenuProps {
  onSignOut: () => void;
  className?: string;
}

export const AccountMenu = ({ onSignOut, className }: AccountMenuProps) => {
  const { t } = useLingui();
  const { theme, label, toggle } = useTheme();

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={t`Menu konta`}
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
              <Trans>Wyloguj się</Trans>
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

interface NavAccountMenuProps {
  name: string;
  email: string;
  isActive: boolean;
  hasUnreadNotifications: boolean;
  hasFriendRequests: boolean;
  photoUrl?: string;
  onSignOut: () => void;
  className: string;
}

// D-084: „Ty” in the bottom navigation; the menu opens above it.
export const NavAccountMenu = ({
  name,
  email,
  isActive,
  hasUnreadNotifications,
  hasFriendRequests,
  photoUrl,
  onSignOut,
  className,
}: NavAccountMenuProps) => {
  const { t } = useLingui();
  const { theme, label, toggle } = useTheme();

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-current={isActive ? "page" : undefined}
        className={cn(className, isActive ? "bg-secondary font-bold" : "text-muted-foreground")}
      >
        <Avatar src={photoUrl} className="size-6" />
        <Trans>Ty</Trans>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="top" align="end" sideOffset={24} className="z-40">
          <Menu.Popup className="flex w-65 flex-col gap-1.5 rounded-lg bg-popover p-3.5 text-popover-foreground shadow-float outline-none">
            <div className="flex items-center gap-3 border-b border-border px-1 pt-0.5 pb-2.5">
              <Avatar src={photoUrl} className="size-12" />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-body-lg font-extrabold">{name}</span>
                <span className="truncate text-body-sm text-muted-foreground">{email}</span>
              </span>
            </div>
            <MenuItem render={<Link to="/profile" />}>
              <MenuItemIcon>
                <UserRound className="size-5" aria-hidden />
              </MenuItemIcon>
              <span className="flex-1">
                <Trans>Profil</Trans>
              </span>
              <ChevronRight className="size-4.5 text-muted-foreground" aria-hidden />
            </MenuItem>
            <MenuSeparator />
            <MenuItem render={<Link to="/friends" />}>
              <MenuItemIcon>
                <Users className="size-5" aria-hidden />
              </MenuItemIcon>
              <span className="flex-1">
                <Trans>Znajomi</Trans>
              </span>
              {hasFriendRequests && <NewDot label={t`Zaproszenia do znajomych`} />}
              <ChevronRight className="size-4.5 text-muted-foreground" aria-hidden />
            </MenuItem>
            <MenuSeparator />
            <MenuItem render={<Link to="/notifications" />}>
              <MenuItemIcon>
                <Bell className="size-5" aria-hidden />
              </MenuItemIcon>
              <span className="flex-1">
                <Trans>Powiadomienia</Trans>
              </span>
              {hasUnreadNotifications && <NewDot label={t`Nowe powiadomienia`} />}
              <ChevronRight className="size-4.5 text-muted-foreground" aria-hidden />
            </MenuItem>
            <MenuSeparator />
            <MenuItem render={<Link to="/availability" />}>
              <MenuItemIcon>
                <CalendarClock className="size-5" aria-hidden />
              </MenuItemIcon>
              <span className="flex-1">
                <Trans>Dostępność</Trans>
              </span>
              <ChevronRight className="size-4.5 text-muted-foreground" aria-hidden />
            </MenuItem>
            <MenuSeparator />
            <MenuItem render={<Link to="/settings" />}>
              <MenuItemIcon>
                <Settings className="size-5" aria-hidden />
              </MenuItemIcon>
              <span className="flex-1">
                <Trans>Ustawienia</Trans>
              </span>
              <ChevronRight className="size-4.5 text-muted-foreground" aria-hidden />
            </MenuItem>
            <MenuSeparator />
            <MenuItem onClick={toggle}>
              <MenuItemIcon>
                <ThemeIcon theme={theme} className="size-5" />
              </MenuItemIcon>
              {label}
            </MenuItem>
            <MenuSeparator />
            <MenuItem onClick={onSignOut}>
              <MenuItemIcon>
                <LogOut className="size-5" aria-hidden />
              </MenuItemIcon>
              <Trans>Wyloguj się</Trans>
            </MenuItem>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
};
