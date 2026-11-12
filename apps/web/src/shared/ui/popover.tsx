import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import type { ReactElement, ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

interface InfoPopoverProps {
  trigger: ReactElement;
  children: ReactNode;
  // A short hint on the dark bubble; a card holds a title, a sentence and a legend (D-091).
  variant?: "hint" | "card";
}

const POPUPS = {
  hint: "max-w-56 rounded-md bg-foreground px-3 py-2.5 text-caption font-semibold text-background",
  card: "flex w-65 flex-col gap-2 rounded-md bg-card px-4 py-3.5 text-body-sm text-foreground",
};

// Opens on tap, hover and keyboard, so it works without a mouse (D-041).
export const InfoPopover = ({ trigger, children, variant = "hint" }: InfoPopoverProps) => (
  <PopoverPrimitive.Root>
    <PopoverPrimitive.Trigger openOnHover delay={150} render={trigger} />
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        side={variant === "card" ? "bottom" : "top"}
        align={variant === "card" ? "start" : "end"}
        sideOffset={8}
        collisionPadding={16}
        className="z-50"
      >
        <PopoverPrimitive.Popup className={cn(POPUPS[variant], "shadow-float outline-none")}>
          {children}
        </PopoverPrimitive.Popup>
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  </PopoverPrimitive.Root>
);

interface PanelPopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactElement;
  title: string;
  children: ReactNode;
}

// A small panel under its trigger, like the „Ty” menu (D-084): a short list to pick from (D-096).
export const PanelPopover = ({
  open,
  onOpenChange,
  trigger,
  title,
  children,
}: PanelPopoverProps) => (
  <PopoverPrimitive.Root open={open} onOpenChange={onOpenChange}>
    <PopoverPrimitive.Trigger render={trigger} />
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        side="bottom"
        align="end"
        sideOffset={8}
        collisionPadding={16}
        className="z-40"
      >
        <PopoverPrimitive.Popup className="flex max-h-112 w-85 flex-col overflow-hidden rounded-lg bg-popover text-popover-foreground shadow-float outline-none">
          <PopoverPrimitive.Title className="px-4 pt-3.5 pb-1.5 text-body-sm font-extrabold">
            {title}
          </PopoverPrimitive.Title>
          <div className="min-h-0 overflow-y-auto">{children}</div>
        </PopoverPrimitive.Popup>
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  </PopoverPrimitive.Root>
);
