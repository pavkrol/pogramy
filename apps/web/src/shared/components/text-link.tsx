import { createLink } from "@tanstack/react-router";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

const Anchor = ({ className, children, ...props }: ComponentProps<"a">) => (
  <a
    className={cn(
      "text-body-sm text-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring",
      className,
    )}
    {...props}
  >
    {children}
  </a>
);

export const TextLink = createLink(Anchor);
