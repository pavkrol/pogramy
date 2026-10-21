import type { ClubPlayer } from "@/api/search/queries";
import { DayPills } from "@/shared/components/day-pills";
import { groupByHours, weekdaysLabel } from "@/shared/lib/recurring";
import { formatRange } from "@/shared/lib/time";

import { PlayerSummary } from "./player-row";

// GAME-02: the player's clubs and recurring windows, days with identical hours on one line (D-073).
export const ClubPlayerRow = ({ entry }: { entry: ClubPlayer }) => {
  const groups = groupByHours(entry.recurringWindows);

  return (
    <li className="flex flex-col gap-3 rounded-lg bg-card p-4 shadow-card">
      <PlayerSummary
        player={entry.player}
        details={
          <span className="text-body-sm text-muted-foreground">
            {entry.player.clubs.map((club) => club.name).join(", ")}
          </span>
        }
      />
      {groups.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {groups.map((group) => (
            <li
              key={`${group.start}-${group.end}`}
              className="flex items-center justify-between gap-3"
            >
              <span className="sr-only">{weekdaysLabel(group.weekdays)}</span>
              <DayPills weekdays={group.weekdays} />
              <span className="text-body-sm font-bold whitespace-nowrap tabular-nums">
                {formatRange(group.start, group.end)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <span className="text-body-sm text-muted-foreground">Bez stałych terminów</span>
      )}
    </li>
  );
};
