import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";

import { availabilityQuery } from "@/api/availability/queries";
import { FAILURE, failureMessage } from "@/api/errors";
import { AppShell } from "@/shared/components/app-shell";
import { EmptyState } from "@/shared/components/empty-state";
import { type InvitedPlayer, InviteSheet } from "@/shared/components/invite-sheet";
import { type Interval, toMinutes } from "@/shared/lib/time";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import { AppliedFilters } from "../components/applied-filters";
import { FilterPanel } from "../components/filter-panel";
import { SlotFiltersSheet } from "../components/filters-sheet";
import { PlayerRow, RelationLegend } from "../components/player-row";
import { SearchHeader } from "../components/search-header";
import { type SlotDraft, SlotFields } from "../components/slot-fields";
import { useSlotResults } from "../hooks";
import { filtersOf, withClubIds, withFilters } from "../lib/player-filters";
import { checkSlot, hasHours, type SlotSearchParams } from "../lib/slot-search";

const slotInPast = () => t`Ten termin już się zaczął. Wybierz późniejszą godzinę.`;

// Phones and tablets without a slot yet: the slot is the first thing to choose.
const SlotForm = ({ onSubmit }: { onSubmit: (slot: SlotDraft) => void }) => {
  const [slot, setSlot] = useState<SlotDraft>({});
  const [isHoursMode, setIsHoursMode] = useState(false);
  const [error, setError] = useState<string>();

  return (
    <form
      className="flex flex-col gap-5 lg:hidden"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const check = checkSlot(slot);
        const isHourMissing = isHoursMode && (slot.start === undefined || slot.end === undefined);
        if (check.slot && !isHourMissing) {
          onSubmit(slot);
        } else {
          setError(check.error ?? t`Wybierz godzinę`);
        }
      }}
    >
      <SlotFields
        slot={slot}
        onSlotChange={(next) => {
          setSlot(next);
          setError(undefined);
        }}
        isHoursMode={isHoursMode}
        onHoursModeChange={(next) => {
          setIsHoursMode(next);
          setError(undefined);
        }}
        error={error}
      />
      <Button type="submit" size="lg">
        <Trans>Pokaż graczy</Trans>
      </Button>
    </form>
  );
};

const BarLegend = ({ hasSlot }: { hasSlot: boolean }) => (
  <ul className="flex flex-wrap gap-x-4 gap-y-2 text-caption font-semibold text-muted-foreground">
    <li className="flex items-center gap-1.5">
      <Trans>
        <span aria-hidden className="h-2.5 w-4.5 rounded-sm bg-availability-free" />
        Ma wolne
      </Trans>
    </li>
    {hasSlot && (
      <li className="flex items-center gap-1.5">
        <Trans>
          <span aria-hidden className="h-2.5 w-4.5 rounded-sm bg-availability-slot" />
          Twój termin
        </Trans>
      </li>
    )}
  </ul>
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
  const [isHoursMode, setIsHoursMode] = useState(() => hasHours(params));
  const [invitee, setInvitee] = useState<{ player: InvitedPlayer; free: Interval[] }>();
  const { search } = results;
  const slot: Interval | undefined =
    search?.start !== undefined && search.end !== undefined
      ? { start: search.start, end: search.end }
      : undefined;
  const players = results.players.map((entry) => ({
    entry,
    free: entry.free.map((time) => ({ start: toMinutes(time.start), end: toMinutes(time.end) })),
  }));

  return (
    <AppShell active="search">
      <main className="flex w-full flex-col gap-6 lg:h-full lg:min-h-0">
        <SearchHeader title={t`Na konkretny termin`} />
        <div className="flex flex-col gap-4 lg:flex lg:min-h-0 lg:flex-1 lg:flex-row lg:gap-10">
          <aside
            aria-label={t`Filtry`}
            className="hidden lg:block lg:w-80 lg:shrink-0 lg:overflow-y-auto lg:pr-6 lg:pb-6"
          >
            <FilterPanel
              slotFields={
                <SlotFields
                  slot={params}
                  onSlotChange={(next) => onParamsChange({ ...params, ...next })}
                  isHoursMode={isHoursMode}
                  onHoursModeChange={setIsHoursMode}
                  error={results.slotError}
                />
              }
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
              <EmptyState
                illustration="pickDay"
                className="hidden lg:flex lg:max-w-170 lg:flex-1 lg:self-start"
              >
                <Trans>Wybierz dzień.</Trans>
              </EmptyState>
            </>
          )}
          {search && (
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
                isSlotShown={false}
                className="hidden flex-wrap lg:flex"
              />
              {results.error && (
                <Alert tone="error">
                  <AlertTitle>
                    {failureMessage(results.error, FAILURE.loadPlayers, {
                      SLOT_IN_PAST: slotInPast(),
                    })}
                  </AlertTitle>
                </Alert>
              )}
              {!results.isLoading && !results.error && results.players.length === 0 && (
                <EmptyState illustration="noMatches">
                  <Trans>Nikt nie pasuje do wybranych filtrów.</Trans>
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
                  <BarLegend hasSlot={slot !== undefined} />
                  <ul className="flex flex-col gap-2.5">
                    {players.map(({ entry, free }) => (
                      <PlayerRow
                        key={entry.player.id}
                        player={entry.player}
                        free={free}
                        slot={slot}
                        date={search.date}
                        hasPendingInvitation={entry.hasPendingInvitation}
                        onInvite={() => setInvitee({ player: entry.player, free })}
                      />
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}
        </div>
      </main>
      {invitee && search && (
        <InviteSheet
          player={invitee.player}
          clubs={clubs}
          date={search.date}
          free={{ date: search.date, intervals: invitee.free }}
          onClose={() => setInvitee(undefined)}
        />
      )}
      {isFiltersOpen && (
        <SlotFiltersSheet
          params={params}
          clubs={clubs}
          onApply={(next) => onParamsChange(next, true)}
          onClose={() => setIsFiltersOpen(false)}
        />
      )}
    </AppShell>
  );
};
