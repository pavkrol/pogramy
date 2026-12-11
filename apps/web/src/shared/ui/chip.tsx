import { t } from "@lingui/core/macro";
import { X } from "lucide-react";

import { cn } from "@/shared/lib/utils";

interface ChipProps {
  label: string;
  onRemove: () => void;
  className?: string;
}

// The "×" keeps a 44 px touch target beyond its visible circle.
export const Chip = ({ label, onRemove, className }: ChipProps) => (
  <span
    className={cn(
      "flex h-control-sm shrink-0 items-center gap-1 rounded-full whitespace-nowrap border border-border bg-card pr-2 pl-4 text-body-sm font-bold text-foreground shadow-card",
      className,
    )}
  >
    {label}
    <button
      type="button"
      aria-label={t`Usuń: ${label}`}
      className="relative flex size-6 items-center justify-center rounded-full text-muted-foreground outline-none after:absolute after:-inset-2.5 hover:bg-selected focus-visible:ring-2 focus-visible:ring-ring"
      onClick={onRemove}
    >
      <X aria-hidden className="size-4" strokeWidth={2.4} />
    </button>
  </span>
);
