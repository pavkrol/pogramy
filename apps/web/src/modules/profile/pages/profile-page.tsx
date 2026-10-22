import { useSuspenseQuery } from "@tanstack/react-query";
import { notFound, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router";
import { CalendarPlus, ChevronLeft } from "lucide-react";
import { useState } from "react";

import { availabilityQuery } from "@/api/availability/queries";
import { playerQuery } from "@/api/players/queries";
import { AppShell } from "@/shared/components/app-shell";
import { Avatar } from "@/shared/components/avatar";
import { InviteSheet } from "@/shared/components/invite-sheet";
import { RecurringWindows } from "@/shared/components/recurring-windows";
import { playerMeta, TOURNAMENT_LABELS } from "@/shared/lib/player";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import { ProfileSection, ValueRow } from "../components/profile-section";

const MONTH_YEAR = new Intl.DateTimeFormat("pl", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const BackButton = () => {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const navigate = useNavigate();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Wróć"
      className="-ml-2.5"
      onClick={() => (canGoBack ? router.history.back() : void navigate({ to: "/search" }))}
    >
      <ChevronLeft className="size-6" aria-hidden />
    </Button>
  );
};

interface ProfilePageProps {
  viewerId: string;
  playerId: string;
  // The day of the slot search the profile was opened from (D-075).
  date?: string;
}

// PRO-03, D-075: the parts with data so far; attendance, messages, follows and blocks come later.
export const ProfilePage = ({ viewerId, playerId, date }: ProfilePageProps) => {
  const { data: player } = useSuspenseQuery(playerQuery(playerId));
  const { data: availability } = useSuspenseQuery(availabilityQuery(viewerId));
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isSent, setIsSent] = useState(false);
  if (!player) {
    throw notFound();
  }
  const isViewer = player.id === viewerId;

  return (
    <AppShell active="search">
      <main className="flex w-full flex-col gap-5 lg:max-w-240">
        <div className="pr-14 lg:pr-0">
          <BackButton />
        </div>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-6">
          <section
            aria-label={player.displayName}
            className="flex flex-col gap-5 lg:w-80 lg:shrink-0 lg:rounded-xl lg:bg-card lg:p-6 lg:shadow-card"
          >
            <div className="flex flex-col items-center gap-1.5 text-center">
              <Avatar className="size-22" />
              <h1 className="mt-2 text-title-1">{player.displayName}</h1>
              <span className="text-body text-muted-foreground">{playerMeta(player)}</span>
            </div>
            {!isViewer && (
              <Button size="lg" onClick={() => setIsInviteOpen(true)}>
                <CalendarPlus aria-hidden />
                Zaproś do gry
              </Button>
            )}
            {isSent && (
              <Alert tone="success">
                <AlertTitle>Zaproszenie wysłane.</AlertTitle>
              </Alert>
            )}
          </section>
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <ProfileSection title="O graczu">
              <dl>
                {player.playingSince && (
                  <ValueRow
                    label="Gra od"
                    value={MONTH_YEAR.format(new Date(`${player.playingSince}T00:00:00Z`))}
                  />
                )}
                {player.tournamentExperience && (
                  <ValueRow
                    label="Turnieje"
                    value={TOURNAMENT_LABELS[player.tournamentExperience]}
                  />
                )}
                <ValueRow label="Kluby" value={player.clubs.map((club) => club.name).join(", ")} />
              </dl>
            </ProfileSection>
            {player.recurringWindows.length > 0 && (
              <ProfileSection title="Stałe terminy">
                <div className="pt-2 pb-3">
                  <RecurringWindows windows={player.recurringWindows} />
                </div>
              </ProfileSection>
            )}
          </div>
        </div>
      </main>
      {isInviteOpen && (
        <InviteSheet
          player={player}
          clubs={availability.clubs}
          date={date}
          onSent={() => setIsSent(true)}
          onClose={() => setIsInviteOpen(false)}
        />
      )}
    </AppShell>
  );
};
