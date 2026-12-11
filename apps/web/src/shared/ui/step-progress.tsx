import { Trans } from "@lingui/react/macro";

import { cn } from "@/shared/lib/utils";

interface StepProgressProps {
  label: string;
  current: number;
  total: number;
}

// Design system StepProgress (D-091): where the player is in a series of steps.
export const StepProgress = ({ label, current, total }: StepProgressProps) => (
  <div
    role="progressbar"
    aria-label={label}
    aria-valuemin={1}
    aria-valuemax={total}
    aria-valuenow={current}
    className="flex flex-col gap-1.5"
  >
    <span className="text-caption font-bold text-muted-foreground">
      <Trans>
        {label} {current} z {total}
      </Trans>
    </span>
    <span className="flex gap-1">
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          className={cn("h-1 flex-1 rounded-full", index < current ? "bg-primary" : "bg-border")}
        />
      ))}
    </span>
  </div>
);
