import { Input as InputPrimitive } from "@base-ui/react/input";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

export const Input = ({ className, ...props }: ComponentProps<"input">) => (
  <InputPrimitive
    data-slot="input"
    className={cn(
      "h-control-lg w-full min-w-0 rounded-md border border-input bg-card px-4 text-body text-foreground transition outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-40 aria-invalid:border-error aria-invalid:outline-1 aria-invalid:-outline-offset-2 aria-invalid:outline-error",
      className,
    )}
    {...props}
  />
);
