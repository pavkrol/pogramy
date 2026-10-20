import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

// Native select: the system picker on phones, styled like Input.
export const Select = ({ className, children, ...props }: ComponentProps<"select">) => (
  <div className={cn("relative", props.disabled && "opacity-40", className)}>
    <select
      className="h-control-lg w-full appearance-none rounded-md border border-input bg-card pr-11 pl-4 text-body text-foreground tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-error aria-invalid:outline-1 aria-invalid:-outline-offset-2 aria-invalid:outline-error"
      {...props}
    >
      {children}
    </select>
    <ChevronDown
      aria-hidden
      className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted-foreground"
    />
  </div>
);
