import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { SlidersHorizontal } from "lucide-react";

import type { Club } from "@/api/clubs/queries";
import { formatDayWithDate } from "@/shared/lib/dates";
import { ACTIVITY_LABELS, LEVEL_CODES, SIDE_LABELS } from "@/shared/lib/player";
import { formatRange } from "@/shared/lib/time";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Chip } from "@/shared/ui/chip";

import { appliedFilterCount, withoutFilters } from "../lib/player-filters";
import type { SlotSearchParams } from "../lib/slot-search";

const without = <T,>(values: T[] | undefined, value: T) => {
  const rest = (values ?? []).filter((item) => item !== value);
  return rest.length > 0 ? rest : undefined;
};

// GAME-02 passes filters without a slot, so no slot chip shows.
interface AppliedFiltersProps<P extends SlotSearchParams> {
  params: P;
  clubs: Club[];
  onParamsChange: (params: P) => void;
  onOpenFilters?: () => void;
  // Desktop keeps the slot in the filter column, so it needs no chip.
  isSlotShown?: boolean;
  className?: string;
}

export const AppliedFilters = <P extends SlotSearchParams>({
  params,
  clubs,
  onParamsChange,
  onOpenFilters,
  isSlotShown = true,
  className,
}: AppliedFiltersProps<P>) => {
  const count = appliedFilterCount(params);
  const { date, start, end } = params;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {onOpenFilters && (
        <Button size="sm" className="shrink-0" onClick={onOpenFilters}>
          <SlidersHorizontal aria-hidden />
          <Trans>Filtry</Trans>
          {count > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-primary-foreground text-caption text-primary">
              {count}
            </span>
          )}
        </Button>
      )}
      {isSlotShown && date && (
        <Chip
          label={formatDayWithDate(date)}
          onRemove={() =>
            onParamsChange({ ...params, date: undefined, start: undefined, end: undefined })
          }
        />
      )}
      {/* D-095: removing the hours goes back to the whole day. */}
      {isSlotShown && date && start !== undefined && end !== undefined && (
        <Chip
          label={formatRange(start, end)}
          onRemove={() => onParamsChange({ ...params, start: undefined, end: undefined })}
        />
      )}
      {params.clubIds?.map((clubId) => (
        <Chip
          key={clubId}
          label={clubs.find((club) => club.id === clubId)?.name ?? ""}
          onRemove={() => onParamsChange({ ...params, clubIds: without(params.clubIds, clubId) })}
        />
      ))}
      {params.levels?.map((level) => (
        <Chip
          key={level}
          label={LEVEL_CODES[level]}
          onRemove={() => onParamsChange({ ...params, levels: without(params.levels, level) })}
        />
      ))}
      {params.sides?.map((side) => (
        <Chip
          key={side}
          label={SIDE_LABELS[side]}
          onRemove={() => onParamsChange({ ...params, sides: without(params.sides, side) })}
        />
      ))}
      {params.activities?.map((activity) => (
        <Chip
          key={activity}
          label={ACTIVITY_LABELS[activity]}
          onRemove={() =>
            onParamsChange({ ...params, activities: without(params.activities, activity) })
          }
        />
      ))}
      {params.isFriendsOnly && (
        <Chip
          label={t`Tylko znajomi i obserwowani`}
          onRemove={() => onParamsChange({ ...params, isFriendsOnly: undefined })}
        />
      )}
      {count > 0 && (
        <Button
          variant="link"
          size="sm"
          className="shrink-0"
          onClick={() => onParamsChange(withoutFilters(params))}
        >
          <Trans>Wyczyść</Trans>
        </Button>
      )}
    </div>
  );
};
