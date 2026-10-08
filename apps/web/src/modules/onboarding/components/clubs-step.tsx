import { MAX_CLUBS } from "@pogramy/validation";
import { Check, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useController, type UseFormReturn } from "react-hook-form";

import { FieldError } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";

import { type Club, groupByCity, matchesSearch } from "../clubs";
import type { OnboardingValues } from "../onboarding-form";

interface ClubsStepProps {
  form: UseFormReturn<OnboardingValues>;
  clubs: Club[];
}

export const ClubsStep = ({ form, clubs }: ClubsStepProps) => {
  const { field, fieldState } = useController({ control: form.control, name: "clubIds" });
  const [search, setSearch] = useState("");
  const selected = field.value;
  const limitReached = selected.length >= MAX_CLUBS;
  const groups = groupByCity(clubs.filter((club) => matchesSearch(club, search)));
  const selectedClubs = selected.flatMap((id) => clubs.filter((club) => club.id === id));

  const chipsRef = useRef<HTMLUListElement>(null);

  // A newly picked club is added at the end of the row; keep it in view.
  useEffect(() => {
    chipsRef.current?.scrollTo({ left: chipsRef.current.scrollWidth, behavior: "smooth" });
  }, [selected.length]);

  const toggle = (id: string) =>
    field.onChange(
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
          aria-label="Szukaj klubu"
          placeholder="Szukaj klubu albo miejscowości"
          className="pl-11.5"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-caption font-bold text-muted-foreground">
          {selectedClubs.length > 0 ? `Wybrane: ${selectedClubs.length}` : "Wybrane"}
          {limitReached && ` (najwyżej ${MAX_CLUBS})`}
        </span>
        {/* One row of fixed height: picking a club never pushes the list down. */}
        <div className="flex h-9 items-center">
          {selectedClubs.length > 0 ? (
            <ul ref={chipsRef} className="flex min-w-0 flex-1 gap-2 overflow-x-auto">
              {selectedClubs.map((club) => (
                <li
                  key={club.id}
                  className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-secondary pr-1.5 pl-3.5 text-body-sm font-bold text-secondary-foreground"
                >
                  {club.name}
                  <button
                    type="button"
                    aria-label={`Usuń ${club.name}`}
                    className="flex size-7 items-center justify-center rounded-full outline-none hover:bg-card/50 focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => toggle(club.id)}
                  >
                    <X aria-hidden className="size-4" strokeWidth={2.4} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            !fieldState.error && (
              <span className="text-body-sm text-muted-foreground">Nic jeszcze nie wybrano</span>
            )
          )}
          {selectedClubs.length === 0 && (
            <FieldError id="clubIds-error" errors={[fieldState.error]} />
          )}
        </div>
        {selectedClubs.length > 0 && <FieldError id="clubIds-error" errors={[fieldState.error]} />}
      </div>
      {groups.length === 0 && (
        <p className="py-4 text-center text-body-sm text-muted-foreground">
          Nie znaleźliśmy takiego klubu.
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
                  <label className="group relative flex min-h-16 items-center gap-3.5 px-4 py-2.5 has-disabled:opacity-40 has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-inset">
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={checked}
                      disabled={!checked && limitReached}
                      aria-describedby={fieldState.error ? "clubIds-error" : undefined}
                      onChange={() => toggle(club.id)}
                    />
                    <span
                      aria-hidden
                      className="flex size-6 shrink-0 items-center justify-center rounded-sm border-2 border-input group-has-checked:border-foreground group-has-checked:bg-foreground"
                    >
                      <Check
                        className="hidden size-4 text-card group-has-checked:block"
                        strokeWidth={3}
                      />
                    </span>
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
