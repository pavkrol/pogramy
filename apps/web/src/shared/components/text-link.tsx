import { createLink } from "@tanstack/react-router";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

const Anchor = ({ className, children, ...props }: ComponentProps<"a">) => (
  <a
    className={cn(
      "rounded-sm text-body-sm text-foreground underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      className,
    )}
    {...props}
  >
    {children}
  </a>
);

export const TextLink = createLink(Anchor);
