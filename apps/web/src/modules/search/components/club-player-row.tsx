import { Trans } from "@lingui/react/macro";
import { ChevronRight } from "lucide-react";

import type { ClubPlayer } from "@/api/search/queries";
import { PlayerStats } from "@/shared/components/player-stats";
import { RecurringWindows } from "@/shared/components/recurring-windows";

import { PlayerSummary } from "./player-row";

// GAME-02, D-073, D-091: clubs and recurring windows; on desktop the ratings get their own column.
export const ClubPlayerRow = ({ entry }: { entry: ClubPlayer }) => (
  <li className="relative flex gap-6 rounded-lg bg-card p-4 shadow-card">
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <PlayerSummary
        player={entry.player}
        isWide
        details={
          <span className="text-body-sm text-muted-foreground">
            {entry.player.clubs.map((club) => club.name).join(", ")}
          </span>
        }
      />
      {entry.recurringWindows.length > 0 ? (
        <RecurringWindows windows={entry.recurringWindows} />
      ) : (
        <span className="text-body-sm text-muted-foreground">
          <Trans>Bez stałych terminów</Trans>
        </span>
      )}
    </div>
    <div className="hidden w-50 shrink-0 flex-col justify-center border-l border-border pl-5 lg:flex">
      <PlayerStats player={entry.player} size="md" className="flex flex-col items-start gap-1" />
    </div>
    <ChevronRight
      aria-hidden
      className="absolute top-4 right-4 hidden size-5 text-muted-foreground lg:block"
    />
  </li>
);
