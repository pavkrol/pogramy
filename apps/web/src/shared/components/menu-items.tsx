import { Menu } from "@base-ui/react/menu";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

// Design system: items of the „Ty” menu and of the player menu „⋯” (D-084, D-086).
export const MenuItem = ({ className, ...props }: Menu.Item.Props) => (
  <Menu.Item
    className={cn(
      "flex min-h-13 items-center gap-3.5 rounded-md px-1 text-body font-bold outline-none data-highlighted:bg-selected",
      className,
    )}
    {...props}
  />
);

export const MenuItemIcon = ({ children }: { children: ReactNode }) => (
  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-selected">
    {children}
  </span>
);

export const MenuSeparator = () => <span aria-hidden className="ml-13.5 h-px bg-border" />;
