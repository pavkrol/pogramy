import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";

import { availabilityQuery } from "@/api/availability/queries";
import { FAILURE, failureMessage } from "@/api/errors";
import { AppShell } from "@/shared/components/app-shell";
import { EmptyState } from "@/shared/components/empty-state";
import { Alert, AlertTitle } from "@/shared/ui/alert";

import { AppliedFilters } from "../components/applied-filters";
import { ClubPlayerRow } from "../components/club-player-row";
import { FilterPanel } from "../components/filter-panel";
import { ClubFiltersSheet } from "../components/filters-sheet";
import { RelationLegend } from "../components/player-row";
import { SearchHeader } from "../components/search-header";
import { useClubPlayerResults } from "../hooks";
import {
  appliedFilterCount,
  filtersOf,
  type PlayerFilterParams,
  withClubIds,
  withFilters,
} from "../lib/player-filters";

interface ClubPlayersPageProps {
  playerId: string;
  params: PlayerFilterParams;
  onParamsChange: (params: PlayerFilterParams, isNewSearch?: boolean) => void;
}

// GAME-02, D-070, D-073
export const ClubPlayersPage = ({ playerId, params, onParamsChange }: ClubPlayersPageProps) => {
  const { data: availability } = useSuspenseQuery(availabilityQuery(playerId));
  const clubs = availability.clubs;
  const results = useClubPlayerResults(params);
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const isEmpty = !results.isLoading && !results.error && results.players.length === 0;

  return (
    <AppShell active="search">
      <main className="flex w-full flex-col gap-6 lg:h-full lg:min-h-0">
        <SearchHeader title={t`Do regularnej gry`} />
        <div className="flex flex-col gap-4 lg:flex lg:min-h-0 lg:flex-1 lg:flex-row lg:gap-10">
          <aside
            aria-label={t`Filtry`}
            className="hidden lg:block lg:w-80 lg:shrink-0 lg:overflow-y-auto lg:pr-6 lg:pb-6"
          >
            <FilterPanel
              clubs={clubs}
              clubIds={params.clubIds ?? []}
              onClubIdsChange={(clubIds) => onParamsChange(withClubIds(params, clubIds))}
              filters={filtersOf(params)}
              onFiltersChange={(filters) => onParamsChange(withFilters(params, filters))}
              counts={results.counts}
            />
          </aside>
          <section
            aria-label={t`Wyniki`}
            className="flex flex-col gap-4 lg:max-w-170 lg:min-w-0 lg:flex-1 lg:overflow-y-auto lg:pr-3 lg:pb-6 lg:pl-1"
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
              className="hidden flex-wrap lg:flex"
            />
            {results.error && (
              <Alert tone="error">
                <AlertTitle>{failureMessage(results.error, FAILURE.loadPlayers)}</AlertTitle>
              </Alert>
            )}
            {isEmpty && appliedFilterCount(params) > 0 && (
              <EmptyState illustration="noMatches">
                <Trans>Nikt nie pasuje do wybranych filtrów.</Trans>
              </EmptyState>
            )}
            {isEmpty && appliedFilterCount(params) === 0 && (
              <EmptyState illustration="clubs">
                <Trans>W Twoich klubach nie ma jeszcze innych graczy.</Trans>
              </EmptyState>
            )}
            {!results.isLoading && !results.error && results.players.length > 0 && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-body-sm font-bold">
                    <Trans>Wyniki: {results.players.length}</Trans>
                  </span>
                  <RelationLegend />
                </div>
                <ul className="flex flex-col gap-2.5">
                  {results.players.map((entry) => (
                    <ClubPlayerRow key={entry.player.id} entry={entry} />
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>
      </main>
      {isFiltersOpen && (
        <ClubFiltersSheet
          params={params}
          clubs={clubs}
          onApply={(next) => onParamsChange(next, true)}
          onClose={() => setIsFiltersOpen(false)}
        />
      )}
    </AppShell>
  );
};
