import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarClock } from "lucide-react";
import { useState } from "react";

import { availabilityQuery } from "@/api/availability/queries";
import { AppShell } from "@/shared/components/app-shell";
import { cn } from "@/shared/lib/utils";
import { sessionQuery } from "@/shared/session/session";
import { buttonVariants } from "@/shared/ui/button";

import { HourScale, Legend } from "../components/day-bar";
import { DayRow } from "../components/day-row";
import { HowItWorks } from "../components/how-it-works";
import { WeekSwitcher } from "../components/week-switcher";
import { dayWindows, freeHours, weekDays, weekOffsetLabel, weekRange } from "../lib/schedule";

const StartCard = () => (
  <section className="flex flex-col gap-3.5 rounded-lg bg-card p-5 shadow-card">
    <div className="flex items-center gap-3">
      <span
        aria-hidden
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
      >
        <CalendarClock className="size-5" />
      </span>
      <h2 className="text-title-3">Zacznij od dostępności</h2>
    </div>
    <p className="text-body-sm font-medium text-muted-foreground">
      Ustaw, w które dni i godziny możesz grać. Wtedy inni gracze zobaczą Cię, gdy będzie im kogoś
      brakowało.
    </p>
    <Link to="/availability" className={buttonVariants({ size: "lg" })}>
      Ustaw dostępność
    </Link>
  </section>
);

interface SchedulePageProps {
  playerId: string;
  offset: number;
}

export const SchedulePage = ({ playerId, offset }: SchedulePageProps) => {
  const { data: session } = useQuery(sessionQuery);
  const { data: availability } = useSuspenseQuery(availabilityQuery(playerId));
  const days = weekDays(offset);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const isEmpty =
    availability.recurringWindows.length === 0 && availability.oneOffWindows.length === 0;

  return (
    <AppShell active="schedule">
      <div className="flex gap-12">
        <main className="flex w-full max-w-150 flex-col gap-6">
          <header className="flex items-end justify-between gap-3 pr-14 lg:pr-0">
            <div className="flex flex-col gap-1">
              <span className="text-body-sm text-muted-foreground">
                Cześć, {session?.user.name ?? ""}
              </span>
              <h1 className="text-title-1">Terminarz</h1>
            </div>
            {!isEmpty && (
              <Link
                to="/availability"
                className={cn(buttonVariants({ variant: "link" }), "hidden lg:inline-flex")}
              >
                Zmień terminy
              </Link>
            )}
          </header>
          {isEmpty && <StartCard />}
          <WeekSwitcher offset={offset} range={weekRange(days)} label={weekOffsetLabel(offset)} />
          <div className="flex flex-col gap-3">
            <Legend />
            <HourScale />
            <ol className="flex flex-col gap-3.5">
              {days.map((day) => (
                <DayRow
                  key={day.iso}
                  day={day}
                  free={freeHours(day, availability)}
                  windows={dayWindows(day, availability)}
                  isOpen={openDay === day.iso}
                  onToggle={() => setOpenDay(openDay === day.iso ? null : day.iso)}
                />
              ))}
            </ol>
          </div>
        </main>
        {isEmpty && (
          <aside className="hidden w-75 shrink-0 pt-17.5 lg:block">
            <HowItWorks />
          </aside>
        )}
      </div>
    </AppShell>
  );
};
