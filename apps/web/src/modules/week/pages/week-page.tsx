import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { CalendarClock } from "lucide-react";

import { ThemeToggle } from "@/shared/components/theme-toggle";
import { EmptyDay, Timeline, TimelineDay } from "@/shared/components/timeline";
import { formatDayWithDate, nextDays } from "@/shared/lib/dates";
import { sessionQuery } from "@/shared/session/session";
import { useSignOut } from "@/shared/session/use-sign-out";
import { Button } from "@/shared/ui/button";

import { AccountMenu } from "../components/account-menu";
import { HowItWorks } from "../components/how-it-works";
import { Sidebar } from "../components/sidebar";

const DAYS_SHOWN = 6;

export const WeekPage = () => {
  const { data: session } = useQuery(sessionQuery);
  const signOut = useSignOut();
  const navigate = useNavigate();
  const days = nextDays(DAYS_SHOWN);
  const first = days.at(0);
  const last = days.at(-1);
  const name = session?.user.name ?? "";

  const onSignOut = () =>
    signOut.mutate(undefined, { onSuccess: () => void navigate({ to: "/" }) });

  return (
    <div className="min-h-dvh bg-app lg:flex lg:h-dvh lg:gap-14 lg:p-4">
      <div className="hidden lg:flex">
        <Sidebar name={name} email={session?.user.email ?? ""} onSignOut={onSignOut} />
      </div>
      <div className="flex gap-12 lg:flex-1 lg:overflow-y-auto lg:pt-8 lg:pr-10">
        <main className="flex w-full max-w-150 flex-col gap-6 px-5 pt-14 pb-10 lg:gap-7 lg:px-0 lg:pt-0">
          <header className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-body-sm text-muted-foreground">Cześć, {name}</span>
              <h1 className="text-title-1">Twój tydzień</h1>
              {first && last && (
                <span className="text-body-sm font-medium text-muted-foreground">
                  {formatDayWithDate(first.date)} — {formatDayWithDate(last.date)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <ThemeToggle />
              <AccountMenu name={name} onSignOut={onSignOut} className="lg:hidden" />
            </div>
          </header>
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
              Ustaw, w które dni i godziny możesz grać. Wtedy inni gracze zobaczą Cię, gdy będzie im
              kogoś brakowało.
            </p>
            {/* Enabled with the availability screen. */}
            <Button className="w-full" disabled>
              Ustaw dostępność
            </Button>
          </section>
          <Timeline>
            {days.map((day, index) => (
              <TimelineDay
                key={day.date.toISOString()}
                weekday={day.weekday}
                day={day.day}
                today={index === 0}
              >
                <EmptyDay />
              </TimelineDay>
            ))}
          </Timeline>
        </main>
        <aside className="hidden w-75 shrink-0 pt-17.5 lg:block">
          <HowItWorks />
        </aside>
      </div>
    </div>
  );
};
