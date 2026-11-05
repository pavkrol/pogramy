import type { LucideIcon } from "lucide-react";

import { cn } from "@/shared/lib/utils";

const TONES = {
  info: "bg-info text-info-foreground",
  success: "bg-success text-success-foreground",
  error: "bg-error text-error-foreground",
  neutral: "bg-neutral text-neutral-foreground",
  subtle: "bg-selected text-muted-foreground",
};

interface StatusIconProps {
  icon: LucideIcon;
  tone: keyof typeof TONES;
}

export const StatusIcon = ({ icon: Icon, tone }: StatusIconProps) => (
  <span
    aria-hidden
    className={cn("flex size-16 shrink-0 items-center justify-center rounded-full", TONES[tone])}
  >
    <Icon className="size-7.5" strokeWidth={2.2} />
  </span>
);
