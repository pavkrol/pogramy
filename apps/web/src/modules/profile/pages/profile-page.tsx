import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, notFound, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router";
import { CalendarPlus, ChevronLeft, MessageSquareText } from "lucide-react";
import { useState } from "react";

import { availabilityQuery } from "@/api/availability/queries";
import { playerQuery } from "@/api/players/queries";
import { AppShell } from "@/shared/components/app-shell";
import { Avatar } from "@/shared/components/avatar";
import { InviteSheet } from "@/shared/components/invite-sheet";
import { PlayerSafetyActions, UnblockButton } from "@/shared/components/player-safety-actions";
import { PlayerStats } from "@/shared/components/player-stats";
import { RecurringWindows } from "@/shared/components/recurring-windows";
import { intlLocale } from "@/shared/lib/locale";
import { ACTIVITY_LABELS, playerMeta } from "@/shared/lib/player";
import { Badge } from "@/shared/ui/badge";
import { Button, buttonVariants } from "@/shared/ui/button";

import { ProfileSection, ValueRow } from "../components/profile-section";
import { RelationshipActions } from "../components/relationship-actions";

const monthYear = () =>
  new Intl.DateTimeFormat(intlLocale(), {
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
      aria-label={t`Wróć`}
      className="-ml-2.5 lg:ml-0"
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

// PRO-03, D-075, D-086, D-091, D-101
export const ProfilePage = ({ viewerId, playerId, date }: ProfilePageProps) => {
  const { data: player } = useSuspenseQuery(playerQuery(playerId));
  const { data: availability } = useSuspenseQuery(availabilityQuery(viewerId));
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  if (!player) {
    throw notFound();
  }
  const isViewer = player.id === viewerId;

  return (
    <AppShell active="search">
      <main className="flex w-full flex-col gap-5 lg:max-w-240">
        <div className="flex items-center justify-between">
          <BackButton />
          {!isViewer && !player.isBlockedByMe && (
            <PlayerSafetyActions
              player={player}
              variant="menu"
              isFromConversation={false}
              className="lg:hidden"
            />
          )}
        </div>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-6">
          <section
            aria-label={player.displayName}
            className="flex flex-col gap-5 lg:w-112 lg:shrink-0 lg:rounded-xl lg:bg-card lg:p-6 lg:shadow-card"
          >
            <div className="flex flex-col items-center gap-1.5 text-center">
              <Avatar src={player.photo?.url} className="size-22" />
              <h1 className="mt-2 text-title-1">{player.displayName}</h1>
              {player.isBlockedByMe ? (
                <Badge tone="neutral" className="mt-1">
                  <Trans>Zablokowane</Trans>
                </Badge>
              ) : (
                <>
                  <span className="text-body text-muted-foreground">{playerMeta(player)}</span>
                  {player.activities.length > 0 && (
                    <ul aria-label={t`Aktywności`} className="mt-1 flex justify-center gap-1.5">
                      {player.activities.map((activity) => (
                        <li key={activity}>
                          <Badge tone="secondary" size="md">
                            {ACTIVITY_LABELS[activity]}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                  <PlayerStats player={player} size="md" isStacked className="mt-2.5 w-full" />
                </>
              )}
            </div>
            {player.isBlockedByMe && <UnblockButton playerId={player.id} />}
            {!isViewer && !player.isBlockedByMe && (
              <Button size="lg" onClick={() => setIsInviteOpen(true)}>
                <CalendarPlus aria-hidden />
                <Trans>Zaproś do gry</Trans>
              </Button>
            )}
            {player.canMessage && (
              <Link
                to="/messages/$playerId"
                params={{ playerId: player.id }}
                className={buttonVariants({ variant: "secondary" })}
              >
                <MessageSquareText aria-hidden />
                <Trans>Napisz</Trans>
              </Link>
            )}
            {!isViewer && !player.isBlockedByMe && (
              <RelationshipActions player={player} viewerId={viewerId} />
            )}
            {!isViewer && !player.isBlockedByMe && (
              <PlayerSafetyActions
                player={player}
                variant="buttons"
                isFromConversation={false}
                className="hidden justify-center border-t border-border pt-3 lg:flex"
              />
            )}
          </section>
          {!player.isBlockedByMe && (
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <ProfileSection title={t`O graczu`}>
                {player.bio && (
                  <p className="pb-3 text-body wrap-break-word whitespace-pre-line">{player.bio}</p>
                )}
                <dl>
                  {player.playingSince && (
                    <ValueRow
                      label={t`Gra od`}
                      value={monthYear().format(new Date(`${player.playingSince}T00:00:00Z`))}
                    />
                  )}
                  <ValueRow
                    label={t`Kluby`}
                    value={player.clubs.map((club) => club.name).join(", ")}
                  />
                </dl>
              </ProfileSection>
              {player.recurringWindows.length > 0 && (
                <ProfileSection title={t`Stałe terminy`}>
                  <div className="pt-2 pb-3">
                    <RecurringWindows windows={player.recurringWindows} />
                  </div>
                </ProfileSection>
              )}
            </div>
          )}
        </div>
      </main>
      {isInviteOpen && (
        <InviteSheet
          player={player}
          clubs={availability.clubs}
          date={date}
          onClose={() => setIsInviteOpen(false)}
        />
      )}
    </AppShell>
  );
};
