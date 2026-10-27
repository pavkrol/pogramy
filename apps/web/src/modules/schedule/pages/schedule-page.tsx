import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarClock, Mail } from "lucide-react";
import { useState } from "react";

import { availabilityQuery } from "@/api/availability/queries";
import { invitationsQuery } from "@/api/invitations/queries";
import { AppShell } from "@/shared/components/app-shell";
import { NavRowLink } from "@/shared/components/nav-card";
import { useNewInvitations } from "@/shared/hooks/use-new-invitations";
import { pluralForm } from "@/shared/lib/plural";
import { cn } from "@/shared/lib/utils";
import { sessionQuery } from "@/shared/session/session";
import { buttonVariants } from "@/shared/ui/button";

import { HourScale, Legend } from "../components/day-bar";
import { DayRow } from "../components/day-row";
import { HowItWorks } from "../components/how-it-works";
import { WeekSwitcher } from "../components/week-switcher";
import {
  closedByOtherParty,
  dayWindows,
  freeHours,
  invitationsOnDay,
  teamCompleteOffers,
  weekDays,
  weekOffsetLabel,
  weekRange,
  withoutGames,
} from "../lib/schedule";

const WAITING = { one: "czeka", few: "czekają", many: "czeka" };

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
  const { data: week = [] } = useQuery(
    invitationsQuery({
      status: ["PENDING", "ACCEPTED", "CANCELLED"],
      from: days[0]?.iso,
      to: days.at(-1)?.iso,
    }),
  );
  const { data: waiting = [] } = useQuery(
    invitationsQuery({ box: "RECEIVED", status: ["PENDING"] }),
  );
  const games = week.filter((invitation) => invitation.status === "ACCEPTED");
  // D-078: Terminarz shows only the invitations the player has to answer.
  const received = week.filter(
    (invitation) => invitation.status === "PENDING" && invitation.invitee.id === playerId,
  );
  const closed = closedByOtherParty(week, playerId);
  const newIds = useNewInvitations([...games, ...received, ...closed]);
  const offers = teamCompleteOffers(week, playerId);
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
          {waiting.length > 0 && (
            <NavRowLink
              to="/invitations"
              icon={Mail}
              title="Zaproszenia"
              description={`${waiting.length} ${pluralForm(waiting.length, WAITING)} na odpowiedź`}
            />
          )}
          <WeekSwitcher offset={offset} range={weekRange(days)} label={weekOffsetLabel(offset)} />
          <div className="flex flex-col gap-3">
            <Legend />
            <HourScale />
            <ol className="flex flex-col gap-3.5">
              {days.map((day) => (
                <DayRow
                  key={day.iso}
                  day={day}
                  free={withoutGames(freeHours(day, availability), invitationsOnDay(day, games))}
                  windows={dayWindows(day, availability)}
                  games={invitationsOnDay(day, games)}
                  invitations={invitationsOnDay(day, received)}
                  closed={invitationsOnDay(day, closed)}
                  teamCompleteOffers={offers}
                  viewerId={playerId}
                  newIds={newIds}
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
