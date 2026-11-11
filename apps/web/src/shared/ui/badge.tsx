import { cva, type VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

// Design system Badge: „Nowe” uses info (D-078); invitation statuses use the others (D-081); activities on the profile use secondary (D-093).
const badgeVariants = cva("inline-flex items-center rounded-full border text-caption font-bold", {
  variants: {
    tone: {
      info: "border-info-border bg-info-subtle text-info-text",
      success: "border-success-border bg-success-subtle text-success-text",
      warning: "border-warning-border bg-warning-subtle text-warning-text",
      error: "border-error-border bg-error-subtle text-error-text",
      neutral: "border-neutral-border bg-neutral-subtle text-neutral-text",
      secondary: "border-transparent bg-secondary text-secondary-foreground",
    },
    size: {
      sm: "h-5.5 px-2",
      md: "h-6.5 px-2.5",
    },
  },
  defaultVariants: { tone: "info", size: "sm" },
});

interface BadgeProps extends VariantProps<typeof badgeVariants> {
  children: ReactNode;
  className?: string;
}

export const Badge = ({ tone, size, className, children }: BadgeProps) => (
  <span className={cn(badgeVariants({ tone, size }), className)}>{children}</span>
);
