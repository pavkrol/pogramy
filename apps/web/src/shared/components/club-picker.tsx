import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { MAX_CLUBS } from "@pogramy/validation";
import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FieldError as FormError } from "react-hook-form";

import type { Club } from "@/api/clubs/queries";
import { groupByCity, matchesSearch } from "@/shared/lib/clubs";
import { Checkbox } from "@/shared/ui/checkbox";
import { Chip } from "@/shared/ui/chip";
import { FieldError } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";

interface ClubPickerProps {
  clubs: Club[];
  value: string[];
  onChange: (clubIds: string[]) => void;
  error?: FormError;
}

export const ClubPicker = ({ clubs, value: selected, onChange, error }: ClubPickerProps) => {
  const [search, setSearch] = useState("");
  const limitReached = selected.length >= MAX_CLUBS;
  const groups = groupByCity(clubs.filter((club) => matchesSearch(club, search)));
  const selectedClubs = selected.flatMap((id) => clubs.filter((club) => club.id === id));
  const count = selectedClubs.length;

  const chipsRef = useRef<HTMLUListElement>(null);

  // A newly picked club is added at the end of the row; keep it in view.
  useEffect(() => {
    chipsRef.current?.scrollTo({ left: chipsRef.current.scrollWidth, behavior: "smooth" });
  }, [selected.length]);

  const toggle = (id: string) =>
    onChange(
      selected.includes(id)
        ? selected.filter((selectedId) => selectedId !== id)
        : [...selected, id],
    );

  return (
    <div className="flex flex-col gap-5">
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          enterKeyHint="search"
          aria-label={t`Szukaj klubu`}
          placeholder={t`Szukaj klubu albo miejscowości`}
          className="pl-11.5"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-caption font-bold text-muted-foreground">
          {selectedClubs.length === 0 && t`Wybrane`}
          {selectedClubs.length > 0 && !limitReached && t`Wybrane: ${count}`}
          {limitReached && t`Wybrane: ${count} (najwyżej ${MAX_CLUBS})`}
        </span>
        {/* One row of fixed height: picking a club never pushes the list down. */}
        <div className="flex h-11 items-center">
          {selectedClubs.length > 0 ? (
            <ul ref={chipsRef} className="flex min-w-0 flex-1 gap-2 overflow-x-auto py-1">
              {selectedClubs.map((club) => (
                <li key={club.id}>
                  <Chip label={club.name} onRemove={() => toggle(club.id)} />
                </li>
              ))}
            </ul>
          ) : (
            !error && (
              <span className="text-body-sm text-muted-foreground">
                <Trans>Nic jeszcze nie wybrano</Trans>
              </span>
            )
          )}
          {selectedClubs.length === 0 && <FieldError id="clubIds-error" errors={[error]} />}
        </div>
        {selectedClubs.length > 0 && <FieldError id="clubIds-error" errors={[error]} />}
      </div>
      {groups.length === 0 && (
        <p className="py-4 text-center text-body-sm text-muted-foreground">
          <Trans>Nie znaleźliśmy takiego klubu.</Trans>
        </p>
      )}
      {groups.map((group) => (
        <section key={group.city} className="flex flex-col gap-2" aria-label={group.city}>
          <h2 className="pl-1 text-eyebrow text-muted-foreground uppercase">{group.city}</h2>
          <ul className="overflow-hidden rounded-lg bg-card shadow-card lg:border lg:border-border lg:shadow-none">
            {group.clubs.map((club) => {
              const checked = selected.includes(club.id);
              return (
                <li key={club.id} className="border-b border-border last:border-b-0">
                  <label className="flex min-h-16 items-center gap-3.5 px-4 py-2.5 has-disabled:opacity-40">
                    <Checkbox
                      checked={checked}
                      disabled={!checked && limitReached}
                      aria-describedby={error ? "clubIds-error" : undefined}
                      onCheckedChange={() => toggle(club.id)}
                      // The whole row dims when disabled, so the box itself stays opaque.
                      className="data-disabled:opacity-100"
                    />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-body font-bold">{club.name}</span>
                      {club.address && (
                        <span className="text-caption text-muted-foreground">{club.address}</span>
                      )}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
};
