import { useState } from "react";

import type { Club } from "@/api/clubs/queries";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { Button } from "@/shared/ui/button";

import { useSlotResults } from "../hooks";
import {
  filtersOf,
  type SlotSearchParams,
  withClubIds,
  withFilters,
  withoutFilters,
} from "../lib/slot-search";
import { FilterPanel } from "./filter-panel";

interface FiltersSheetProps {
  params: SlotSearchParams;
  clubs: Club[];
  onApply: (params: SlotSearchParams) => void;
  onClose: () => void;
}

// Phones and tablets: changes apply on „Pokaż wyniki”, with the count updated as you go (D-070).
export const FiltersSheet = ({ params, clubs, onApply, onClose }: FiltersSheetProps) => {
  const [draft, setDraft] = useState(params);
  const results = useSlotResults(draft);

  return (
    <SheetDialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      title="Filtry"
    >
      <FilterPanel
        slot={draft}
        onSlotChange={(slot) => setDraft({ ...draft, ...slot })}
        slotError={results.slotError}
        clubs={clubs}
        clubIds={draft.clubIds ?? []}
        onClubIdsChange={(clubIds) => setDraft(withClubIds(draft, clubIds))}
        filters={filtersOf(draft)}
        onFiltersChange={(filters) => setDraft(withFilters(draft, filters))}
        counts={results.counts}
      />
      <div className="sticky -bottom-8 -mx-5 -mb-8 mt-6 flex items-center gap-3 border-t border-border bg-background px-5 pt-3 pb-8">
        <Button variant="ghost" onClick={() => setDraft(withoutFilters(draft))}>
          Wyczyść
        </Button>
        <Button
          size="lg"
          className="flex-1"
          disabled={!results.search}
          onClick={() => {
            onApply(draft);
            onClose();
          }}
        >
          Pokaż wyniki{results.search && results.counts ? ` (${results.players.length})` : ""}
        </Button>
      </div>
    </SheetDialog>
  );
};
