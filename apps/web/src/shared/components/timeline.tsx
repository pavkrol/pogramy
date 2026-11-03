import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

interface TimelineProps {
  children: ReactNode;
  // Start spaces its days a little more than the welcome preview (D-085).
  isRelaxed?: boolean;
  className?: string;
}

export const Timeline = ({ children, isRelaxed = false, className }: TimelineProps) => (
  <div className={cn("relative", className)}>
    <span aria-hidden className="absolute inset-y-2.5 left-14.5 w-0.5 bg-timeline-axis" />
    <ol className={cn("relative flex flex-col", isRelaxed ? "gap-4.5" : "gap-3.5")}>{children}</ol>
  </div>
);

interface TimelineDayProps {
  weekday: string;
  day: number;
  today?: boolean;
  // Start: a day with nothing on it takes one short line (D-085).
  isCompact?: boolean;
  hasTodayLabel?: boolean;
  id?: string;
  children?: ReactNode;
}

export const TimelineDay = ({
  weekday,
  day,
  today = false,
  isCompact = false,
  hasTodayLabel = false,
  id,
  children,
}: TimelineDayProps) =>
  isCompact ? (
    <li id={id} className="flex scroll-mt-24 items-center gap-2">
      <span className="w-11 shrink-0 text-right text-caption font-bold text-muted-foreground">
        <span className="text-tab-label uppercase">{weekday}</span> {day}
      </span>
      <span className="flex w-4 shrink-0 justify-center">
        {today ? (
          <span className="size-3.5 rounded-full bg-timeline-dot ring-4 ring-secondary" />
        ) : (
          <span className="size-2.5 rounded-full border-2 border-neutral-border bg-background" />
        )}
      </span>
    </li>
  ) : (
    <li id={id} className="flex scroll-mt-24 items-start gap-2">
      <span className="flex w-11 shrink-0 flex-col items-end pt-0.5">
        <span className="text-caption text-muted-foreground uppercase">{weekday}</span>
        <span className={cn("text-title-3", today && "text-timeline-dot")}>{day}</span>
        {today && hasTodayLabel && (
          <span className="text-tab-label font-extrabold text-timeline-dot uppercase">dziś</span>
        )}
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
