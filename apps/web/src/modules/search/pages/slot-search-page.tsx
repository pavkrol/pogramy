import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";

import { availabilityQuery } from "@/api/availability/queries";
import { GraphQLRequestError } from "@/api/client";
import { AppShell } from "@/shared/components/app-shell";
import { SlotScale } from "@/shared/components/availability-bar";
import { type Interval, scaleFor, toMinutes } from "@/shared/lib/time";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import { AppliedFilters } from "../components/applied-filters";
import { FilterPanel } from "../components/filter-panel";
import { FiltersSheet } from "../components/filters-sheet";
import { PlayerRow, RelationIcon } from "../components/player-row";
import { SearchHeader } from "../components/search-header";
import { type SlotDraft, SlotFields } from "../components/slot-fields";
import { useSlotResults } from "../hooks";
import {
  checkSlot,
  filtersOf,
  slotLabel,
  type SlotSearchParams,
  withClubIds,
  withFilters,
} from "../slot-search";

const failureMessage = (error: Error) =>
  error instanceof GraphQLRequestError && error.code === "SLOT_IN_PAST"
    ? "Ten termin już się zaczął. Wybierz późniejszą godzinę."
    : "Nie udało się wczytać graczy. Sprawdź połączenie i spróbuj ponownie.";

// Phones and tablets without a slot yet: the slot is the first thing to choose.
const SlotForm = ({ onSubmit }: { onSubmit: (slot: SlotDraft) => void }) => {
  const [slot, setSlot] = useState<SlotDraft>({});
  const [error, setError] = useState<string>();

  return (
    <form
      className="flex flex-col gap-5 lg:hidden"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const check = checkSlot(slot);
        if (check.slot) {
          onSubmit(slot);
        } else {
          setError(check.error);
        }
      }}
    >
      <SlotFields
        slot={slot}
        onSlotChange={(next) => {
          setSlot(next);
          setError(undefined);
        }}
        error={error}
      />
      <Button type="submit" size="lg">
        Pokaż graczy
      </Button>
    </form>
  );
};

const Legend = () => (
  <span className="flex gap-4 text-caption text-muted-foreground">
    <span className="flex items-center gap-1.5">
      <RelationIcon kind="friend" />
      Znajomi
    </span>
    <span className="flex items-center gap-1.5">
      <RelationIcon kind="followed" />
      Obserwujesz
    </span>
  </span>
);

interface SlotSearchPageProps {
  playerId: string;
  params: SlotSearchParams;
  onParamsChange: (params: SlotSearchParams, isNewSearch?: boolean) => void;
}

// GAME-01, D-070, D-071
export const SlotSearchPage = ({ playerId, params, onParamsChange }: SlotSearchPageProps) => {
  const { data: availability } = useSuspenseQuery(availabilityQuery(playerId));
  const clubs = availability.clubs;
  const results = useSlotResults(params);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const { search } = results;
  const slot: Interval | undefined =
    search?.start !== undefined && search.end !== undefined
      ? { start: search.start, end: search.end }
      : undefined;
  const players = results.players.map((entry) => ({
    entry,
    free: entry.free.map((time) => ({ start: toMinutes(time.start), end: toMinutes(time.end) })),
  }));
  const scale = scaleFor([...(slot ? [slot] : []), ...players.flatMap(({ free }) => free)]);

  return (
    <AppShell active="search">
      <main className="flex w-full flex-col gap-6 lg:h-full lg:min-h-0">
        <SearchHeader title="Na konkretny termin" />
        <div className="flex flex-col gap-4 lg:flex lg:min-h-0 lg:flex-1 lg:flex-row lg:gap-10">
          <aside
            aria-label="Filtry"
            className="hidden lg:block lg:w-80 lg:shrink-0 lg:overflow-y-auto lg:pr-6 lg:pb-6"
          >
            <FilterPanel
              slot={params}
              onSlotChange={(next) => onParamsChange({ ...params, ...next })}
              slotError={results.slotError}
              clubs={clubs}
              clubIds={params.clubIds ?? []}
              onClubIdsChange={(clubIds) => onParamsChange(withClubIds(params, clubIds))}
              filters={filtersOf(params)}
              onFiltersChange={(filters) => onParamsChange(withFilters(params, filters))}
              counts={results.counts}
            />
          </aside>
          {!search && (
            <>
              <SlotForm onSubmit={(next) => onParamsChange({ ...params, ...next }, true)} />
              <p className="hidden rounded-lg border-2 border-dashed border-border p-6 text-center text-body text-muted-foreground lg:block lg:max-w-170 lg:flex-1 lg:self-start">
                Wybierz dzień i godziny.
              </p>
            </>
          )}
          {search && (
            <section
              aria-label="Wyniki"
              className="flex flex-col gap-4 lg:max-w-170 lg:min-w-0 lg:flex-1 lg:overflow-y-auto lg:px-1 lg:pb-6"
            >
              <AppliedFilters
                params={params}
                clubs={clubs}
                onParamsChange={onParamsChange}
                onOpenFilters={() => setIsFiltersOpen(true)}
                className="-mx-5 overflow-x-auto px-5 py-1 md:mx-0 md:flex-wrap md:px-0 lg:hidden"
              />
              <AppliedFilters
                params={params}
                clubs={clubs}
                onParamsChange={onParamsChange}
                isSlotShown={false}
                className="hidden flex-wrap lg:flex"
              />
              {results.error && (
                <Alert tone="error">
                  <AlertTitle>{failureMessage(results.error)}</AlertTitle>
                </Alert>
              )}
              {!results.isLoading && !results.error && results.players.length === 0 && (
                <p className="rounded-lg border-2 border-dashed border-border p-6 text-center text-body text-muted-foreground">
                  Nikt nie pasuje do wybranych filtrów.
                </p>
              )}
              {!results.isLoading && !results.error && results.players.length > 0 && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-body-sm font-bold">Wyniki: {results.players.length}</span>
                    <Legend />
                  </div>
                  <SlotScale
                    slot={slot}
                    scale={scale}
                    label={`Szukasz: ${slotLabel(search.date, search.start, search.end)}`}
                  />
                  <ul className="rounded-lg bg-card shadow-card">
                    {players.map(({ entry, free }) => (
                      <PlayerRow
                        key={entry.player.id}
                        player={entry.player}
                        free={free}
                        slot={slot}
                        scale={scale}
                      />
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}
        </div>
      </main>
      {isFiltersOpen && (
        <FiltersSheet
          params={params}
          clubs={clubs}
          onApply={(next) => onParamsChange(next, true)}
          onClose={() => setIsFiltersOpen(false)}
        />
      )}
    </AppShell>
  );
};
