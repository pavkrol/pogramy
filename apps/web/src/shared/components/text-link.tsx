import { createLink } from "@tanstack/react-router";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

interface AnchorProps extends ComponentProps<"a"> {
  // "inherit" takes the colour and size of the text around it, e.g. a banner's.
  tone?: "default" | "inherit";
}

const Anchor = ({ className, tone = "default", children, ...props }: AnchorProps) => (
  <a
    className={cn(
      "rounded-sm underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      tone === "default" && "text-body-sm text-foreground",
      className,
    )}
    {...props}
  >
    {children}
  </a>
);

export const TextLink = createLink(Anchor);
