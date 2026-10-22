import type { ClubPlayer } from "@/api/search/queries";
import { RecurringWindows } from "@/shared/components/recurring-windows";

import { PlayerSummary } from "./player-row";

// GAME-02: the player's clubs and recurring windows, days with identical hours on one line (D-073).
export const ClubPlayerRow = ({ entry }: { entry: ClubPlayer }) => {
  return (
    <li className="relative flex flex-col gap-3 rounded-lg bg-card p-4 shadow-card">
      <PlayerSummary
        player={entry.player}
        details={
          <span className="text-body-sm text-muted-foreground">
            {entry.player.clubs.map((club) => club.name).join(", ")}
          </span>
        }
      />
      {entry.recurringWindows.length > 0 ? (
        <RecurringWindows windows={entry.recurringWindows} />
      ) : (
        <span className="text-body-sm text-muted-foreground">Bez stałych terminów</span>
      )}
    </li>
  );
};
