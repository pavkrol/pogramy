import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { invitationsQuery } from "@/api/invitations/queries";
import { freeTogetherQuery } from "@/api/search/queries";
import { InvitationCard } from "@/shared/components/invitation-card";
import { TextLink } from "@/shared/components/text-link";
import { Timeline, TimelineDay } from "@/shared/components/timeline";
import { SHORT_WEEKDAYS } from "@/shared/lib/dates";
import { toMinutes } from "@/shared/lib/time";
import { ErrorState } from "@/shared/ui/error-state";

import {
  closedByOtherParty,
  invitationsOnDay,
  teamCompleteOffers,
  weekDays,
  weekHeading,
} from "../lib/schedule";
import { ClosedCard } from "./closed-card";
import { FreeTime } from "./free-time";
import { GameCard } from "./game-card";
import { WeekSkeleton } from "./week-skeleton";

interface WeekSectionProps {
  offset: number;
  viewerId: string;
  hasAvailability: boolean;
  newIds: ReadonlySet<string>;
  // Set on the last loaded week: called when it scrolls into view (D-085).
  onReachEnd?: () => void;
}

export const WeekSection = ({
  offset,
  viewerId,
  hasAvailability,
  newIds,
  onReachEnd,
}: WeekSectionProps) => {
  const allDays = weekDays(offset);
  const days = allDays.filter((day) => !day.past);
  const from = days[0]?.iso ?? "";
  const to = days.at(-1)?.iso ?? "";
  const weekQuery = useQuery(
    invitationsQuery({ status: ["PENDING", "ACCEPTED", "CANCELLED"], from, to }),
  );
  const freeQuery = useQuery(freeTogetherQuery(from, to));
  const { data: week } = weekQuery;
  const { data: free } = freeQuery;
  const endRef = useRef<HTMLDivElement>(null);
  const isLoaded = week !== undefined && free !== undefined;
  const failed = [weekQuery, freeQuery].filter(
    (query) => query.isError && query.data === undefined,
  );
  const retry = () => failed.forEach((query) => void query.refetch());

  useEffect(() => {
    const element = endRef.current;
    if (!element || !onReachEnd || !isLoaded) {
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        onReachEnd();
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [onReachEnd, isLoaded]);

  const heading = weekHeading(offset, allDays);
  const games = (week ?? []).filter((invitation) => invitation.status === "ACCEPTED");
  // D-078: the timeline shows only the pending invitations the player has to answer.
  const received = (week ?? []).filter(
    (invitation) => invitation.status === "PENDING" && invitation.invitee.id === viewerId,
  );
  const closed = closedByOtherParty(week ?? [], viewerId);
  const offers = teamCompleteOffers(week ?? [], viewerId);
  const isEmpty =
    games.length === 0 && received.length === 0 && closed.length === 0 && free?.length === 0;

  return (
    <section aria-label={heading.title} className="flex flex-col gap-3.5">
      <h2 className="flex items-baseline gap-2 pt-1.5 pb-0.5">
        <span className="text-body-lg font-extrabold">{heading.title}</span>
        {heading.range && (
          <span className="text-caption font-medium text-muted-foreground">{heading.range}</span>
        )}
      </h2>
      {failed.length > 0 && (
        <ErrorState
          message="Nie udało się wczytać tego tygodnia."
          isRetrying={failed.some((query) => query.isFetching)}
          onRetry={retry}
          className="rounded-lg bg-card p-5 shadow-card"
        />
      )}
      {failed.length === 0 && !isLoaded && <WeekSkeleton />}
      {isLoaded && (
        <>
          {offset === 0 && isEmpty && !hasAvailability && (
            <p className="pl-13 text-body-sm font-medium text-muted-foreground">
              Brak wydarzeń w tym tygodniu.{" "}
              <TextLink to="/availability" className="font-bold">
                Ustaw dostępność
              </TextLink>
              , żeby inni mogli Cię znaleźć.
            </p>
          )}
          <div ref={endRef}>
            <Timeline isRelaxed>
              {days.map((day) => {
                const items = [
                  ...invitationsOnDay(day, games).map(({ invitation, start, end }) => ({
                    key: invitation.id,
                    start,
                    node: (
                      <GameCard
                        invitation={invitation}
                        viewerId={viewerId}
                        start={start}
                        end={end}
                        isToday={day.today}
                        isNew={newIds.has(invitation.id)}
                        waiting={offers.get(invitation.id) ?? 0}
                      />
                    ),
                  })),
                  ...invitationsOnDay(day, received).map(({ invitation, start }) => ({
                    key: invitation.id,
                    start,
                    node: (
                      <InvitationCard
                        invitation={invitation}
                        viewerId={viewerId}
                        hasDate={false}
                        isNew={newIds.has(invitation.id)}
                      />
                    ),
                  })),
                  ...invitationsOnDay(day, closed).map(({ invitation, start, end }) => ({
                    key: invitation.id,
                    start,
                    node: (
                      <ClosedCard
                        invitation={invitation}
                        viewerId={viewerId}
                        start={start}
                        end={end}
                        isNew={newIds.has(invitation.id)}
                      />
                    ),
                  })),
                  ...(free ?? [])
                    .filter((entry) => entry.date === day.iso)
                    .map((entry) => ({
                      key: `free-${entry.start}`,
                      start: toMinutes(entry.start),
                      node: <FreeTime entry={entry} />,
                    })),
                ].sort((a, b) => a.start - b.start);
                return (
                  <TimelineDay
                    key={day.iso}
                    id={`day-${day.iso}`}
                    weekday={SHORT_WEEKDAYS[day.weekday - 1] ?? ""}
                    day={day.date.getUTCDate()}
                    today={day.today}
                    hasTodayLabel
                    isCompact={items.length === 0}
                  >
                    <ul className="flex flex-col gap-2">
                      {items.map((item) => (
                        <li key={item.key}>{item.node}</li>
                      ))}
                    </ul>
                  </TimelineDay>
                );
              })}
            </Timeline>
          </div>
        </>
      )}
    </section>
  );
};
