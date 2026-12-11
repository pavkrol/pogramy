import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { type ReactNode, useState } from "react";

import type { Club } from "@/api/clubs/queries";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { Button } from "@/shared/ui/button";

import { useClubPlayerResults, useSlotResults } from "../hooks";
import {
  filtersOf,
  type PlayerFilterParams,
  withClubIds,
  withFilters,
  withoutFilters,
} from "../lib/player-filters";
import { hasHours, type SlotSearchParams } from "../lib/slot-search";
import { FilterPanel } from "./filter-panel";
import { SlotFields } from "./slot-fields";

interface FiltersSheetFrameProps {
  children: ReactNode;
  resultCount?: number;
  onClear: () => void;
  onApply: () => void;
  onClose: () => void;
}

// Phones and tablets: changes apply on „Pokaż wyniki”, with the count updated as you go (D-070).
const FiltersSheetFrame = ({
  children,
  resultCount,
  onClear,
  onApply,
  onClose,
}: FiltersSheetFrameProps) => (
  <SheetDialog
    open
    onOpenChange={(isOpen) => {
      if (!isOpen) {
        onClose();
      }
    }}
    title={t`Filtry`}
  >
    {children}
    <div className="sticky -bottom-8 -mx-5 -mb-8 mt-6 flex items-center gap-3 border-t border-border bg-background px-5 pt-3 pb-8">
      <Button variant="ghost" onClick={onClear}>
        <Trans>Wyczyść</Trans>
      </Button>
      <Button
        size="lg"
        className="flex-1"
        disabled={resultCount === undefined}
        onClick={() => {
          onApply();
          onClose();
        }}
      >
        <Trans>Pokaż wyniki</Trans>
        {resultCount === undefined ? "" : ` (${resultCount})`}
      </Button>
    </div>
  </SheetDialog>
);

interface FiltersSheetProps<P> {
  params: P;
  clubs: Club[];
  onApply: (params: P) => void;
  onClose: () => void;
}

export const SlotFiltersSheet = ({
  params,
  clubs,
  onApply,
  onClose,
}: FiltersSheetProps<SlotSearchParams>) => {
  const [draft, setDraft] = useState(params);
  const [isHoursMode, setIsHoursMode] = useState(() => hasHours(params));
  const results = useSlotResults(draft);

  return (
    <FiltersSheetFrame
      resultCount={results.search && results.counts ? results.players.length : undefined}
      onClear={() => setDraft(withoutFilters(draft))}
      onApply={() => onApply(draft)}
      onClose={onClose}
    >
      <FilterPanel
        slotFields={
          <SlotFields
            slot={draft}
            onSlotChange={(slot) => setDraft({ ...draft, ...slot })}
            isHoursMode={isHoursMode}
            onHoursModeChange={setIsHoursMode}
            error={results.slotError}
          />
        }
        clubs={clubs}
        clubIds={draft.clubIds ?? []}
        onClubIdsChange={(clubIds) => setDraft(withClubIds(draft, clubIds))}
        filters={filtersOf(draft)}
        onFiltersChange={(filters) => setDraft(withFilters(draft, filters))}
        counts={results.counts}
      />
    </FiltersSheetFrame>
  );
};

export const ClubFiltersSheet = ({
  params,
  clubs,
  onApply,
  onClose,
}: FiltersSheetProps<PlayerFilterParams>) => {
  const [draft, setDraft] = useState(params);
  const results = useClubPlayerResults(draft);

  return (
    <FiltersSheetFrame
      resultCount={results.counts ? results.players.length : undefined}
      onClear={() => setDraft(withoutFilters(draft))}
      onApply={() => onApply(draft)}
      onClose={onClose}
    >
      <FilterPanel
        clubs={clubs}
        clubIds={draft.clubIds ?? []}
        onClubIdsChange={(clubIds) => setDraft(withClubIds(draft, clubIds))}
        filters={filtersOf(draft)}
        onFiltersChange={(filters) => setDraft(withFilters(draft, filters))}
        counts={results.counts}
      />
    </FiltersSheetFrame>
  );
};
