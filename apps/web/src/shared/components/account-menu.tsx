import { Menu } from "@base-ui/react/menu";
import { LogOut } from "lucide-react";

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
