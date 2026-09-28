import { Clock } from "lucide-react";
import type { ReactNode } from "react";

import { EmptyDay, Timeline, TimelineDay } from "@/shared/components/timeline";
import { nextDays } from "@/shared/lib/dates";
import { cn } from "@/shared/lib/utils";

const Avatar = ({ initials, className }: { initials: string; className?: string }) => (
  <span
    className={cn(
      "flex shrink-0 items-center justify-center rounded-full bg-secondary font-bold text-secondary-foreground",
      className,
    )}
  >
    {initials}
  </span>
);

const Pill = ({ children }: { children: ReactNode }) => (
  <span className="flex h-control-sm items-center rounded-full bg-primary px-4 text-body-sm font-bold text-primary-foreground">
    {children}
  </span>
);

// Decorative sample week on the welcome screen; hidden from assistive technology.
export const WeekPreview = ({ className }: { className?: string }) => {
  const [today, tomorrow, dayAfter, , fourthDay] = nextDays(5);
  if (!today || !tomorrow || !dayAfter || !fourthDay) {
    return null;
  }

  return (
    <div aria-hidden className={cn("pointer-events-none select-none", className)}>
      <Timeline>
        <TimelineDay weekday={today.weekday} day={today.day} today>
          <div className="flex items-center justify-between gap-3 rounded-lg bg-card p-4 shadow-card">
            <span className="flex flex-col gap-0.5">
              <span className="text-caption font-bold text-muted-foreground">
                Dziś · umówiona gra
              </span>
              <span className="text-title-1 tabular-nums">19:00</span>
              <span className="text-button font-semibold">z Martą Kowalczyk</span>
              <span className="text-body-sm font-medium text-muted-foreground">
                Padel Arena Gdynia · do 20:30
              </span>
            </span>
            <Avatar initials="MK" className="size-avatar-md text-body-lg" />
          </div>
        </TimelineDay>
        <TimelineDay weekday={tomorrow.weekday} day={tomorrow.day}>
          <div className="flex items-center justify-between gap-2.5 rounded-lg border-2 border-dashed border-pending-border bg-card px-3.5 py-3">
            <span className="flex flex-col">
              <span className="text-button">10:00 · Tomasz Wiśniewski</span>
              <span className="text-body-sm font-medium text-muted-foreground">
                zaprasza Cię · Sopot
              </span>
            </span>
            <span className="text-body-sm font-bold text-secondary-foreground">Odpowiedz</span>
          </div>
        </TimelineDay>
        <TimelineDay weekday={dayAfter.weekday} day={dayAfter.day}>
          <EmptyDay />
        </TimelineDay>
        <TimelineDay weekday={fourthDay.weekday} day={fourthDay.day}>
          <div className="flex flex-col gap-1.5">
            <span className="flex items-center gap-1.5 self-start rounded-full bg-secondary px-2.5 py-1 text-caption text-secondary-foreground">
              <Clock className="size-3.5" />
              Masz wolne 18:00–21:00
            </span>
            <div className="flex items-center gap-3 rounded-lg bg-card px-3.5 py-3">
              <Avatar initials="KN" className="size-10 text-body-sm" />
              <span className="flex-1 text-body-sm font-medium">
                <b className="font-bold">Kuba Nowak</b> też ma wtedy wolne. Dawno nie graliście.
              </span>
              <Pill>Zaproś</Pill>
            </div>
          </div>
        </TimelineDay>
      </Timeline>
    </div>
  );
};
