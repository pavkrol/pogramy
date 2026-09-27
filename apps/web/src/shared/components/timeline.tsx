import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

export const Timeline = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("relative", className)}>
    <span aria-hidden className="absolute inset-y-2.5 left-14.5 w-0.5 bg-timeline-axis" />
    <ol className="relative flex flex-col gap-3.5">{children}</ol>
  </div>
);

interface TimelineDayProps {
  weekday: string;
  day: number;
  today?: boolean;
  children: ReactNode;
}

export const TimelineDay = ({ weekday, day, today = false, children }: TimelineDayProps) => (
  <li className="flex items-start gap-2">
    <span className="flex w-11 shrink-0 flex-col items-end pt-0.5">
      <span className="text-caption text-muted-foreground uppercase">{weekday}</span>
      <span className={cn("text-title-3", today && "text-timeline-dot")}>{day}</span>
    </span>
    <span className="flex w-4 shrink-0 justify-center pt-2.5">
      {today ? (
        <span className="size-3.5 rounded-full bg-timeline-dot ring-4 ring-secondary" />
      ) : (
        <span className="mt-px size-2.5 rounded-full border-2 border-timeline-dot bg-background" />
      )}
    </span>
    <div className="min-w-0 flex-1">{children}</div>
  </li>
);

export const EmptyDay = () => (
  <p className="pt-2.5 text-body-sm font-medium text-muted-foreground">Nic zaplanowanego</p>
);
