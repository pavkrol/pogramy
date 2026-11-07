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
  attended: { ring: "stroke-success", dot: "bg-success" },
  absent: { ring: "stroke-neutral", dot: "bg-neutral" },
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
  children: ReactNode;
}

const Stat = ({ label, value, segments, size, children }: StatProps) => (
  <InfoPopover
    variant="card"
    trigger={
      <button
        type="button"
        aria-label={`${label}: ${value}`}
        className="relative flex min-h-11 items-center gap-2 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <StatRing segments={segments} size={size} />
        <span className="flex flex-col leading-tight">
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
  className?: string;
}

// D-031, D-091: aggregates only; each measure needs four ratings, otherwise „Nowy gracz”.
export const PlayerStats = ({ player, size, className }: PlayerStatsProps) => {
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
  const declared = player.level ? ` ${LEVEL_CODES[player.level]}` : "";
  return (
    <div className={cn("flex flex-wrap gap-x-5 gap-y-1", className)}>
      {isAttendanceShown ? (
        <Stat
          label="Frekwencja"
          value={`${attendance.attended}/${attendance.rated}`}
          size={size}
          segments={[
            { value: attendance.attended, className: TONES.attended.ring },
            { value: absent, className: TONES.absent.ring },
          ]}
        >
          <p>Obecność na umówionych meczach według zapraszających.</p>
          <LegendRow
            tone="attended"
            label="Na miejscu"
            value={`${attendance.attended}/${attendance.rated}`}
          />
          <LegendRow tone="absent" label="Nieobecność" value={`${absent}/${attendance.rated}`} />
        </Stat>
      ) : (
        <span className="flex min-h-11 items-center">
          <Badge tone="neutral">Nowy gracz</Badge>
        </span>
      )}
      {isLevelShown ? (
        <Stat
          label="Poziom"
          value={LEVEL_ASSESSMENT_LABELS[prevailingLevel(level)]}
          size={size}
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
        <span className="flex min-h-11 items-center">
          <Badge tone="neutral">Nowy gracz</Badge>
        </span>
      )}
    </div>
  );
};
