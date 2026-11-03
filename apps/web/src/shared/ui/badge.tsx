import { cva, type VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

// Design system Badge: „Nowe” uses info (D-078); invitation statuses use the others (D-081).
const badgeVariants = cva(
  "inline-flex h-5.5 items-center rounded-full border px-2 text-caption font-bold",
  {
    variants: {
      tone: {
        info: "border-info-border bg-info-subtle text-info-text",
        success: "border-success-border bg-success-subtle text-success-text",
        warning: "border-warning-border bg-warning-subtle text-warning-text",
        error: "border-error-border bg-error-subtle text-error-text",
        neutral: "border-neutral-border bg-neutral-subtle text-neutral-text",
      },
    },
    defaultVariants: { tone: "info" },
  },
);

interface BadgeProps extends VariantProps<typeof badgeVariants> {
  children: ReactNode;
  className?: string;
}

export const Badge = ({ tone, className, children }: BadgeProps) => (
  <span className={cn(badgeVariants({ tone }), className)}>{children}</span>
);
