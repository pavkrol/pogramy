import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import type { ReactElement } from "react";

interface TooltipProps {
  label: string;
  children: ReactElement<Record<string, unknown>>;
}

// Design system Tooltip (D-087): shows at once, on hover and on keyboard focus.
export const Tooltip = ({ label, children }: TooltipProps) => (
  <TooltipPrimitive.Root>
    <TooltipPrimitive.Trigger delay={0} closeDelay={0} render={children} />
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner side="top" sideOffset={8} className="z-50">
        <TooltipPrimitive.Popup className="rounded-sm bg-foreground px-2.5 py-1.5 text-caption text-background shadow-float">
          {label}
          <TooltipPrimitive.Arrow className="size-2 rotate-45 bg-foreground data-[side=top]:-bottom-1" />
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  </TooltipPrimitive.Root>
);
