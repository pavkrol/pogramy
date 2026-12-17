import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Clock, Star, Users } from "lucide-react";
import type { ReactNode } from "react";

import type { AvailablePlayer } from "@/api/search/queries";
import { AvailabilityBar } from "@/shared/components/availability-bar";
import { Avatar } from "@/shared/components/avatar";
import { PlayerStats } from "@/shared/components/player-stats";
import { playerMeta } from "@/shared/lib/player";
import { formatRange, type Interval } from "@/shared/lib/time";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { InfoPopover } from "@/shared/ui/popover";

export const RelationIcon = ({ kind }: { kind: "friend" | "followed" }) =>
  kind === "friend" ? (
    <Users role="img" aria-label={t`Znajomi`} className="size-4 shrink-0 text-primary" />
  ) : (
    <Star
      role="img"
      aria-label={t`Obserwujesz`}
      className="size-4 shrink-0 fill-primary text-primary"
    />
  );

export const RelationLegend = () => (
  <span className="flex gap-4 text-caption text-muted-foreground">
    <span className="flex items-center gap-1.5">
      <RelationIcon kind="friend" />
      <Trans>Znajomi</Trans>
    </span>
    <span className="flex items-center gap-1.5">
      <RelationIcon kind="followed" />
      <Trans>Obserwujesz</Trans>
    </span>
  </span>
);

interface PlayerSummaryProps {
  player: Pick<
    AvailablePlayer["player"],
    | "id"
    | "displayName"
    | "level"
    | "preferredSide"
    | "relationship"
    | "followedByMe"
    | "attendance"
    | "levelAssessment"
    | "photo"
  >;
  // The day of the slot search, so the profile's invitation starts on it (D-075).
  date?: string;
  details?: ReactNode;
  // A wide card shows the ratings and the arrow in its own column on desktop (D-091).
  isWide?: boolean;
}

// Shared top of the player cards; the name's link covers the whole card (its <li> is `relative`).
export const PlayerSummary = ({ player, date, details, isWide = false }: PlayerSummaryProps) => (
  <div className="flex items-start gap-3">
    <Avatar src={player.photo?.thumbnailUrl} className="size-11" />
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="flex items-center gap-1.5 text-body-lg">
        <Link
          to="/players/$playerId"
          params={{ playerId: player.id }}
          search={{ date }}
          className="outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring"
        >
          {player.displayName}
        </Link>
        {player.relationship === "FRIEND" && <RelationIcon kind="friend" />}
        {player.relationship !== "FRIEND" && player.followedByMe && (
          <RelationIcon kind="followed" />
        )}
      </span>
      <span className="text-body-sm text-muted-foreground">{playerMeta(player)}</span>
      {details}
      <PlayerStats player={player} size="sm" className={cn("mt-1", isWide && "lg:hidden")} />
    </span>
    <ChevronRight
      aria-hidden
      className={cn("size-5 shrink-0 self-start text-muted-foreground", isWide && "lg:hidden")}
    />
  </div>
);

const pending = () => t`Zaproszenie oczekuje na akceptację`;

const PendingInvitation = () => (
  <InfoPopover
    trigger={
      <button
        type="button"
        aria-label={pending()}
        className="relative flex size-11 items-center justify-center rounded-full bg-warning-subtle text-warning-text ring-1 ring-warning-border outline-none ring-inset focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Clock className="size-5" aria-hidden />
      </button>
    }
  >
    {pending()}
  </InfoPopover>
);

interface PlayerRowProps {
  player: AvailablePlayer["player"];
  free: Interval[];
  slot?: Interval;
  date: string;
  hasPendingInvitation: boolean;
  onInvite: () => void;
}

export const PlayerRow = ({
  player,
  free,
  slot,
  date,
  hasPendingInvitation,
  onInvite,
}: PlayerRowProps) => (
  <li className="relative flex flex-col gap-2.5 rounded-lg bg-card p-4 shadow-card">
    <PlayerSummary player={player} date={date} />
    <div className="flex items-end gap-3.5">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="text-body-sm tabular-nums">
          <Trans>Wolne</Trans>{" "}
          {free.map((interval) => formatRange(interval.start, interval.end)).join(", ")}
        </span>
        <AvailabilityBar free={free} slot={slot} />
      </div>
      {/* D-075: a shortcut; the profile holds every action. */}
      <div className="relative pb-2">
        {hasPendingInvitation ? (
          <PendingInvitation />
        ) : (
          <Button variant="secondary" size="sm" onClick={onInvite}>
            <Trans>Zaproś</Trans>
          </Button>
        )}
      </div>
    </div>
  </li>
);
