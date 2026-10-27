import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

// Design system Textarea: the Input look for several lines.
export const Textarea = ({ className, ...props }: ComponentProps<"textarea">) => (
  <textarea
    data-slot="textarea"
    className={cn(
      "min-h-26 w-full min-w-0 resize-none rounded-md border border-input bg-card px-4 py-3 text-body text-foreground transition outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-40 aria-invalid:border-error aria-invalid:outline-1 aria-invalid:-outline-offset-2 aria-invalid:outline-error",
      className,
    )}
    {...props}
  />
);
