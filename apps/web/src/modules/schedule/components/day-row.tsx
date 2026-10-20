import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";

import { SHORT_WEEKDAYS } from "@/shared/lib/dates";
import { formatRange } from "@/shared/lib/time";
import { cn } from "@/shared/lib/utils";
import { buttonVariants } from "@/shared/ui/button";

import type { DayWindow, Interval, ScheduleDay } from "../lib/schedule";
import { DayBar } from "./day-bar";

const KIND_LABEL = { weekly: "co tydzień", once: "jednorazowo" };

const DayLabel = ({ day }: { day: ScheduleDay }) => (
  <span className="flex w-10 shrink-0 flex-col items-center leading-tight">
    <span className="text-caption font-bold text-muted-foreground uppercase">
      {SHORT_WEEKDAYS[day.weekday - 1]}
    </span>
    <span className={cn("text-title-3", day.today && "text-timeline-dot")}>
      {day.date.getUTCDate()}
    </span>
    {day.today && <span className="text-eyebrow text-timeline-dot uppercase">dziś</span>}
  </span>
);

interface DayRowProps {
  day: ScheduleDay;
  free: Interval[];
  windows: DayWindow[];
  isOpen: boolean;
  onToggle: () => void;
}

export const DayRow = ({ day, free, windows, isOpen, onToggle }: DayRowProps) => {
  const detailsId = `day-${day.iso}`;
  const bar = (
    <span className="min-w-0 flex-1 pt-1">
      <DayBar free={free} />
    </span>
  );

  return (
    <li className="flex flex-col gap-2">
      {windows.length === 0 ? (
        <div className={cn("flex items-start gap-3", day.past && "opacity-45")}>
          <DayLabel day={day} />
          {bar}
        </div>
      ) : (
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={detailsId}
          className={cn(
            "flex items-start gap-3 rounded-md text-left outline-none hover:bg-selected/60 focus-visible:ring-2 focus-visible:ring-ring",
            day.past && "opacity-45",
          )}
          onClick={onToggle}
        >
          <DayLabel day={day} />
          {bar}
          <ChevronDown
            aria-hidden
            className={cn(
              "mt-2.5 size-4 shrink-0 text-muted-foreground transition-transform",
              isOpen && "rotate-180",
            )}
          />
        </button>
      )}
      {isOpen && (
        <div
          id={detailsId}
          className="ml-13 flex flex-col gap-2 rounded-lg bg-card p-3.5 shadow-card"
        >
          <ul className="flex flex-col gap-1.5">
            {windows.map((entry) => (
              <li key={`${entry.kind}-${entry.start}`} className="flex items-baseline gap-2">
                <span className="text-body font-bold tabular-nums">
                  {formatRange(entry.start, entry.end)}
                </span>
                <span className="text-body-sm text-muted-foreground">
                  możesz grać · {KIND_LABEL[entry.kind]}
                </span>
              </li>
            ))}
          </ul>
          <Link
            to="/availability"
            className={cn(buttonVariants({ variant: "link", size: "sm" }), "self-start px-0")}
          >
            Zmień terminy
          </Link>
        </div>
      )}
    </li>
  );
};
