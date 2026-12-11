import { Trans } from "@lingui/react/macro";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";

import { availabilityQuery } from "@/api/availability/queries";
import { invitationsQuery } from "@/api/invitations/queries";
import { meQuery } from "@/api/me/queries";
import { conversationsQuery } from "@/api/messages/queries";
import { absencesQuery, pendingRatingsQuery } from "@/api/ratings/queries";
import { freeTogetherQuery } from "@/api/search/queries";
import { AppShell } from "@/shared/components/app-shell";
import { Image } from "@/shared/components/image";
import { useNewInvitations } from "@/shared/hooks/use-new-invitations";
import { toWarsawTime } from "@/shared/lib/dates";
import { sessionQuery } from "@/shared/session/session";

import { AbsenceSheet } from "../components/absence-sheet";
import { EmptyWeek } from "../components/empty-week";
import { NotificationsBell } from "../components/notifications-bell";
import { RatingStepsSheet } from "../components/rating-sheet";
import { StartTiles } from "../components/start-tiles";
import { WeekSection } from "../components/week-section";
import { isWeekEmpty, MAX_WEEKS_AHEAD, weekDays, weekOffsetOf } from "../lib/schedule";
import { startTiles } from "../lib/start-tiles";

const FIRST_WEEKS = 2;

// D-085: tiles with what needs attention, then the timeline from today.
export const StartPage = ({ playerId }: { playerId: string }) => {
  const { data: session } = useQuery(sessionQuery);
  const { data: me } = useQuery(meQuery(playerId));
  const { data: availability } = useSuspenseQuery(availabilityQuery(playerId));
  const thisWeek = weekDays(0).filter((day) => !day.past);
  const [today] = thisWeek;
  const lastDay = weekDays(MAX_WEEKS_AHEAD).at(-1);
  // The same queries as the current week's timeline, so they come from the cache.
  const { data: thisWeekInvitations } = useQuery(
    invitationsQuery({
      status: ["PENDING", "ACCEPTED", "CANCELLED"],
      from: today?.iso ?? "",
      to: thisWeek.at(-1)?.iso ?? "",
    }),
  );
  const { data: thisWeekFreeTime } = useQuery(
    freeTogetherQuery(today?.iso ?? "", thisWeek.at(-1)?.iso ?? ""),
  );
  const { data: received = [] } = useQuery(
    invitationsQuery({ box: "RECEIVED", status: ["PENDING"] }),
  );
  const { data: sent = [] } = useQuery(invitationsQuery({ box: "SENT", status: ["PENDING"] }));
  const { data: conversations = [] } = useQuery(conversationsQuery);
  const { data: ratings = [] } = useQuery(pendingRatingsQuery);
  const [isRating, setIsRating] = useState(false);
  const { data: absences = [] } = useQuery(absencesQuery);
  const [isReviewingAbsence, setIsReviewingAbsence] = useState(false);
  const [firstAbsence] = absences;
  const { data: games = [] } = useQuery(
    invitationsQuery({ status: ["ACCEPTED", "CANCELLED"], from: today?.iso, to: lastDay?.iso }),
  );
  const newIds = useNewInvitations([...games, ...received]);
  // D-079: changes stay on the tile for the visit, also after they are marked as seen.
  const changes = games
    .filter((game) => (game.isNew || newIds.has(game.id)) && new Date(game.slotStart) > new Date())
    .sort((a, b) => a.slotStart.localeCompare(b.slotStart));
  const hasAvailability =
    availability.recurringWindows.length > 0 || availability.oneOffWindows.length > 0;
  const isThisWeekLoaded = thisWeekInvitations !== undefined && thisWeekFreeTime !== undefined;
  const isEmptyWeekShown =
    !hasAvailability &&
    isThisWeekLoaded &&
    isWeekEmpty(thisWeekInvitations, thisWeekFreeTime.length, playerId);
  const tiles = startTiles({
    received: received.length,
    sent: sent.length,
    unreadConversations: conversations.filter((conversation) => conversation.hasUnread).length,
    pendingRatings: ratings.length,
    absences: absences.map((absence) => ({
      name: absence.invitation.inviter.displayName,
      slotStart: absence.invitation.slotStart,
    })),
    changes,
    hasAvailability,
    isWeekEmpty: isEmptyWeekShown,
  });

  const [loadedWeeks, setLoadedWeeks] = useState(FIRST_WEEKS);
  const [firstChange] = changes;
  // The changes tile scrolls to its day, so that week is loaded with the ones before it.
  const weekCount = Math.max(
    loadedWeeks,
    firstChange ? weekOffsetOf(toWarsawTime(firstChange.slotStart).date) + 1 : 0,
  );
  const loadNextWeek = () => setLoadedWeeks((count) => count + 1);
  const name = session?.user.name ?? "";

  return (
    <AppShell active="start">
      <div className="flex gap-8">
        <main className="flex w-full max-w-150 flex-col gap-5.5 lg:gap-6">
          <div className="flex items-start justify-between gap-3">
            <header className="flex flex-col gap-1">
              <span className="text-body-sm text-muted-foreground">
                <Trans>Cześć, {name}</Trans>
              </span>
              <h1 className="text-title-1">
                <Trans>Start</Trans>
              </h1>
            </header>
            <NotificationsBell
              playerId={playerId}
              hasUnread={me?.hasUnreadNotifications ?? false}
            />
          </div>
          {tiles.length > 0 && (
            <StartTiles
              tiles={tiles}
              onRate={() => setIsRating(true)}
              onAbsence={() => setIsReviewingAbsence(true)}
              className="lg:hidden"
            />
          )}
          <div className="flex flex-col gap-3.5">
            {Array.from({ length: weekCount }, (_, offset) => (
              <WeekSection
                key={offset}
                offset={offset}
                viewerId={playerId}
                hasAvailability={hasAvailability}
                newIds={newIds}
                onReachEnd={
                  offset === weekCount - 1 && weekCount <= MAX_WEEKS_AHEAD
                    ? loadNextWeek
                    : undefined
                }
              />
            ))}
          </div>
        </main>
        {tiles.length === 0 && !isEmptyWeekShown && isThisWeekLoaded && (
          // Agreed exception to "no arbitrary values": the illustration centres in the scrolling area.
          <aside className="sticky top-0 hidden h-[calc(100dvh-5rem)] w-85 shrink-0 items-center lg:flex">
            <Image name="onboardingDone" className="w-full" />
          </aside>
        )}
        {(tiles.length > 0 || isEmptyWeekShown) && (
          <aside className="hidden w-85 shrink-0 flex-col gap-6 pt-18 lg:flex">
            {isEmptyWeekShown && <EmptyWeek />}
            {tiles.length > 0 && (
              <StartTiles
                tiles={tiles}
                onRate={() => setIsRating(true)}
                onAbsence={() => setIsReviewingAbsence(true)}
              />
            )}
          </aside>
        )}
      </div>
      {isReviewingAbsence && firstAbsence && (
        <AbsenceSheet
          key={firstAbsence.id}
          absence={firstAbsence}
          onClose={() => setIsReviewingAbsence(false)}
        />
      )}
      {isRating && ratings.length > 0 && (
        <RatingStepsSheet requests={ratings} onClose={() => setIsRating(false)} />
      )}
    </AppShell>
  );
};
