import type { ReactNode } from "react";

import type { Club } from "@/api/clubs/queries";
import { LEVEL_CODES, SIDE_LABELS } from "@/shared/lib/player";
import { Checkbox } from "@/shared/ui/checkbox";

import { type countOptions, LEVELS, type PlayerFilters, SIDES } from "../lib/slot-search";
import { type SlotDraft, SlotFields } from "./slot-fields";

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
  slot: SlotDraft;
  onSlotChange: (slot: SlotDraft) => void;
  slotError?: string;
  clubs: Club[];
  clubIds: string[];
  onClubIdsChange: (clubIds: string[]) => void;
  filters: PlayerFilters;
  onFiltersChange: (filters: PlayerFilters) => void;
  counts?: ReturnType<typeof countOptions>;
}

export const FilterPanel = ({
  slot,
  onSlotChange,
  slotError,
  clubs,
  clubIds,
  onClubIdsChange,
  filters,
  onFiltersChange,
  counts,
}: FilterPanelProps) => (
  <div className="flex flex-col gap-4">
    <Section title="Termin">
      <SlotFields slot={slot} onSlotChange={onSlotChange} error={slotError} />
    </Section>
    <Section title="Kluby">
      {clubs.map((club) => (
        <Option
          key={club.id}
          label={club.name}
          isChecked={clubIds.includes(club.id)}
          onCheckedChange={(isChecked) => onClubIdsChange(toggled(clubIds, club.id, isChecked))}
        />
      ))}
    </Section>
    <Section title="Poziom">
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
    <Section title="Strona">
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
    <Section title="Znajomi">
      <Option
        label="Tylko znajomi i obserwowani"
        count={counts?.friends}
        isChecked={filters.isFriendsOnly}
        onCheckedChange={(isFriendsOnly) => onFiltersChange({ ...filters, isFriendsOnly })}
      />
    </Section>
  </div>
);
