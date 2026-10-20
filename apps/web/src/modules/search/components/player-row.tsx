import { Star, Users } from "lucide-react";

import type { AvailablePlayer } from "@/api/search/queries";
import { AvailabilityBar } from "@/shared/components/availability-bar";
import { Avatar } from "@/shared/components/avatar";
import { LEVEL_CODES, type PreferredSide } from "@/shared/lib/player";
import { formatRange, type Interval } from "@/shared/lib/time";

const SIDE_TEXT: Record<PreferredSide, string> = {
  LEFT: "lewa strona",
  RIGHT: "prawa strona",
  BOTH: "obie strony",
};

export const RelationIcon = ({ kind }: { kind: "friend" | "followed" }) =>
  kind === "friend" ? (
    <Users role="img" aria-label="Znajomi" className="size-4 shrink-0 text-primary" />
  ) : (
    <Star
      role="img"
      aria-label="Obserwujesz"
      className="size-4 shrink-0 fill-primary text-primary"
    />
  );

interface PlayerRowProps {
  player: AvailablePlayer["player"];
  free: Interval[];
  slot?: Interval;
}

export const PlayerRow = ({ player, free, slot }: PlayerRowProps) => {
  const meta = [
    player.level && LEVEL_CODES[player.level],
    player.preferredSide && SIDE_TEXT[player.preferredSide],
  ].filter(Boolean);

  return (
    <li className="flex flex-col gap-2.5 p-4 not-last:border-b not-last:border-border">
      <div className="flex items-center gap-3">
        <Avatar className="size-11" />
        <span className="flex min-w-0 flex-col">
          <span className="flex items-center gap-1.5 text-body-lg">
            {player.displayName}
            {player.relationship === "FRIEND" && <RelationIcon kind="friend" />}
            {player.relationship !== "FRIEND" && player.followedByMe && (
              <RelationIcon kind="followed" />
            )}
          </span>
          <span className="text-body-sm text-muted-foreground">{meta.join(" · ")}</span>
        </span>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-body-sm tabular-nums">
          Wolne {free.map((interval) => formatRange(interval.start, interval.end)).join(", ")}
        </span>
        <AvailabilityBar free={free} slot={slot} />
      </div>
    </li>
  );
};
