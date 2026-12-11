import { t } from "@lingui/core/macro";
import type { ReactNode } from "react";

import type { Club } from "@/api/clubs/queries";
import { ACTIVITY_LABELS, LEVEL_CODES, SIDE_LABELS } from "@/shared/lib/player";
import { Checkbox } from "@/shared/ui/checkbox";

import {
  ACTIVITIES,
  type countOptions,
  LEVELS,
  type PlayerFilters,
  SIDES,
} from "../lib/player-filters";

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="flex flex-col gap-1 border-t border-border pt-4 first:border-t-0 first:pt-0">
    <legend className="float-left mb-2 w-full text-eyebrow text-muted-foreground uppercase">
      {title}
    </legend>
    {children}
  </fieldset>
);

interface OptionProps {
  label: string;
  count?: number;
  isChecked: boolean;
  onCheckedChange: (isChecked: boolean) => void;
}

const Option = ({ label, count, isChecked, onCheckedChange }: OptionProps) => (
  <label className="flex min-h-control-md items-center gap-2.5 text-body-sm lg:min-h-9">
    <Checkbox
      checked={isChecked}
      disabled={count === 0 && !isChecked}
      onCheckedChange={onCheckedChange}
    />
    <span className={count === 0 && !isChecked ? "text-muted-foreground" : undefined}>
      {label}
      {count !== undefined && <span className="text-muted-foreground"> ({count})</span>}
    </span>
  </label>
);

const toggled = <T,>(values: T[], value: T, isChecked: boolean) =>
  isChecked ? [...values, value] : values.filter((item) => item !== value);

interface FilterPanelProps {
  // GAME-01 only: the day and hours; GAME-02 has no slot.
  slotFields?: ReactNode;
  clubs: Club[];
  clubIds: string[];
  onClubIdsChange: (clubIds: string[]) => void;
  filters: PlayerFilters;
  onFiltersChange: (filters: PlayerFilters) => void;
  counts?: ReturnType<typeof countOptions>;
}

export const FilterPanel = ({
  slotFields,
  clubs,
  clubIds,
  onClubIdsChange,
  filters,
  onFiltersChange,
  counts,
}: FilterPanelProps) => (
  <div className="flex flex-col gap-4">
    {slotFields !== undefined && <Section title={t`Termin`}>{slotFields}</Section>}
    <Section title={t`Kluby`}>
      {clubs.map((club) => (
        <Option
          key={club.id}
          label={club.name}
          isChecked={clubIds.includes(club.id)}
          onCheckedChange={(isChecked) => onClubIdsChange(toggled(clubIds, club.id, isChecked))}
        />
      ))}
    </Section>
    <Section title={t`Poziom`}>
      <div className="grid grid-cols-2 gap-x-3 lg:grid-cols-1">
        {LEVELS.map((value) => (
          <Option
            key={value}
            label={LEVEL_CODES[value]}
            count={counts?.levels.find((option) => option.value === value)?.count}
            isChecked={filters.levels.includes(value)}
            onCheckedChange={(isChecked) =>
              onFiltersChange({ ...filters, levels: toggled(filters.levels, value, isChecked) })
            }
          />
        ))}
      </div>
    </Section>
    <Section title={t`Strona`}>
      <div className="grid grid-cols-2 gap-x-3 lg:grid-cols-1">
        {SIDES.map((value) => (
          <Option
            key={value}
            label={SIDE_LABELS[value]}
            count={counts?.sides.find((option) => option.value === value)?.count}
            isChecked={filters.sides.includes(value)}
            onCheckedChange={(isChecked) =>
              onFiltersChange({ ...filters, sides: toggled(filters.sides, value, isChecked) })
            }
          />
        ))}
      </div>
    </Section>
    <Section title={t`Aktywności`}>
      <div className="grid grid-cols-2 gap-x-3 lg:grid-cols-1">
        {ACTIVITIES.map((value) => (
          <Option
            key={value}
            label={ACTIVITY_LABELS[value]}
            count={counts?.activities.find((option) => option.value === value)?.count}
            isChecked={filters.activities.includes(value)}
            onCheckedChange={(isChecked) =>
              onFiltersChange({
                ...filters,
                activities: toggled(filters.activities, value, isChecked),
              })
            }
          />
        ))}
      </div>
    </Section>
    <Section title={t`Znajomi`}>
      <Option
        label={t`Tylko znajomi i obserwowani`}
        count={counts?.friends}
        isChecked={filters.isFriendsOnly}
        onCheckedChange={(isFriendsOnly) => onFiltersChange({ ...filters, isFriendsOnly })}
      />
    </Section>
  </div>
);
