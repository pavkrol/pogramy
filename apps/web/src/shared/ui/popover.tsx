import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import type { ReactElement, ReactNode } from "react";

interface InfoPopoverProps {
  trigger: ReactElement;
  children: ReactNode;
}

// Opens on tap, hover and keyboard, so it works without a mouse (D-041).
export const InfoPopover = ({ trigger, children }: InfoPopoverProps) => (
  <PopoverPrimitive.Root>
    <PopoverPrimitive.Trigger openOnHover delay={150} render={trigger} />
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner side="top" align="end" sideOffset={8} className="z-50">
        <PopoverPrimitive.Popup className="max-w-56 rounded-md bg-foreground px-3 py-2.5 text-caption font-semibold text-background shadow-float outline-none">
          {children}
        </PopoverPrimitive.Popup>
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  </PopoverPrimitive.Root>
);
