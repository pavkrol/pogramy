import type { ReactNode } from "react";

import type { PlayerStats as Stats } from "@/api/ratings/queries";
import { LEVEL_CODES } from "@/shared/lib/player";
import {
  hasEnoughRatings,
  LEVEL_ASSESSMENT_LABELS,
  prevailingLevel,
} from "@/shared/lib/player-stats";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { InfoPopover } from "@/shared/ui/popover";
import { type RingSegment, StatRing } from "@/shared/ui/stat-ring";

const TONES = {
  CORRECT: { ring: "stroke-success", dot: "bg-success" },
  SHOULD_BE_HIGHER: { ring: "stroke-info", dot: "bg-info" },
  SHOULD_BE_LOWER: { ring: "stroke-warning", dot: "bg-warning" },
} as const;

type Tone = keyof typeof TONES;

const LegendRow = ({ tone, label, value }: { tone: Tone; label: string; value: string }) => (
  <span className="flex items-center gap-2">
    <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", TONES[tone].dot)} />
    <span className="flex-1">{label}</span>
    <span className="font-bold tabular-nums">{value}</span>
  </span>
);

interface StatProps {
  label: string;
  value: string;
  segments: RingSegment[];
  size: "sm" | "md";
  isStacked: boolean;
  children: ReactNode;
}

const Stat = ({ label, value, segments, size, isStacked, children }: StatProps) => (
  <InfoPopover
    variant="card"
    trigger={
      <button
        type="button"
        aria-label={`${label}: ${value}`}
        className={cn(
          "relative flex min-h-11 min-w-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isStacked
            ? "flex-1 basis-0 flex-col items-center gap-1.5 px-2 py-1 text-center"
            : "items-center gap-2 text-left",
        )}
      >
        <StatRing segments={segments} size={isStacked ? "lg" : size} />
        <span className={cn("flex min-w-0 flex-col leading-tight", isStacked && "gap-0.5")}>
          <span
            className={cn(
              "text-muted-foreground",
              size === "md" ? "text-caption" : "text-tab-label",
            )}
          >
            {label}
          </span>
          <span
            className={cn(
              "font-bold tabular-nums",
              size === "md" ? "text-body-sm" : "text-caption",
            )}
          >
            {value}
          </span>
        </span>
      </button>
    }
  >
    <strong className="text-body-sm font-extrabold">{label}</strong>
    {children}
  </InfoPopover>
);

interface PlayerStatsProps {
  player: Stats;
  size: "sm" | "md";
  // The profile: each ring above its label, centred in its half, with a line between (D-091).
  isStacked?: boolean;
  className?: string;
}

// D-031, D-091: aggregates only; each measure needs four ratings, otherwise „Nowy gracz”.
export const PlayerStats = ({ player, size, isStacked = false, className }: PlayerStatsProps) => {
  const { attendance, levelAssessment: level } = player;
  const isAttendanceShown = hasEnoughRatings(attendance.rated);
  const isLevelShown = hasEnoughRatings(level.rated);
  if (!isAttendanceShown && !isLevelShown) {
    return (
      <div className={cn("flex", className)}>
        <Badge tone="neutral">Nowy gracz</Badge>
      </div>
    );
  }
  const absent = attendance.rated - attendance.attended;
  const newPlayer = (
    <span
      className={cn("flex min-h-11 items-center", isStacked && "flex-1 basis-0 justify-center")}
    >
      <Badge tone="neutral">Nowy gracz</Badge>
    </span>
  );
  const declared = player.level ? ` ${LEVEL_CODES[player.level]}` : "";
  return (
    // Two equal columns, so the rings stay in place whatever the values (D-091).
    <div
      className={cn(
        isStacked ? "flex items-stretch" : "grid grid-cols-2 gap-x-4 gap-y-1",
        className,
      )}
    >
      {isAttendanceShown ? (
        <Stat
          label="Frekwencja"
          value={`${attendance.attended}/${attendance.rated}`}
          size={size}
          isStacked={isStacked}
          segments={[
            { value: attendance.attended, className: "stroke-success" },
            { value: absent, className: "stroke-neutral" },
          ]}
        >
          <p>Obecność na umówionych meczach według zapraszających.</p>
        </Stat>
      ) : (
        newPlayer
      )}
      {isStacked && <span aria-hidden className="my-1 w-px bg-border" />}
      {isLevelShown ? (
        <Stat
          label="Poziom"
          value={LEVEL_ASSESSMENT_LABELS[prevailingLevel(level)]}
          size={size}
          isStacked={isStacked}
          segments={[
            { value: level.correct, className: TONES.CORRECT.ring },
            { value: level.shouldBeHigher, className: TONES.SHOULD_BE_HIGHER.ring },
            { value: level.shouldBeLower, className: TONES.SHOULD_BE_LOWER.ring },
          ]}
        >
          <p>Ocena innych graczy w porównaniu z deklaracją{declared}.</p>
          <LegendRow
            tone="CORRECT"
            label={LEVEL_ASSESSMENT_LABELS.CORRECT}
            value={`${level.correct}/${level.rated}`}
          />
          <LegendRow
            tone="SHOULD_BE_HIGHER"
            label={LEVEL_ASSESSMENT_LABELS.SHOULD_BE_HIGHER}
            value={`${level.shouldBeHigher}/${level.rated}`}
          />
          <LegendRow
            tone="SHOULD_BE_LOWER"
            label={LEVEL_ASSESSMENT_LABELS.SHOULD_BE_LOWER}
            value={`${level.shouldBeLower}/${level.rated}`}
          />
        </Stat>
      ) : (
        newPlayer
      )}
    </div>
  );
};
