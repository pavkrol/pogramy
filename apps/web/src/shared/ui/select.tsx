import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

interface SelectProps extends Omit<ComponentProps<"select">, "size"> {
  // Forms use the Input height; a compact select fits a table footer (D-088).
  size?: "lg" | "sm";
}

// Native select: the system picker on phones, styled like Input.
export const Select = ({ className, children, size = "lg", ...props }: SelectProps) => (
  <div className={cn("relative", props.disabled && "opacity-40", className)}>
    <select
      className={cn(
        "w-full appearance-none rounded-md border border-input bg-card text-foreground tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-error aria-invalid:outline-1 aria-invalid:-outline-offset-2 aria-invalid:outline-error",
        size === "lg" ? "h-control-lg pr-11 pl-4 text-body" : "h-9 pr-8 pl-3 text-body-sm",
      )}
      {...props}
    >
      {children}
    </select>
    <ChevronDown
      aria-hidden
      className={cn(
        "pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground",
        size === "lg" ? "right-4 size-5" : "right-2.5 size-4",
      )}
    />
  </div>
);
