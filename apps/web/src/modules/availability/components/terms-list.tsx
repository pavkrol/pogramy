import { Pencil, Trash2 } from "lucide-react";
import type { ReactNode } from "react";

import { formatRange } from "@/shared/availability/time";
import { Button } from "@/shared/ui/button";

import { formatOneOffDate, type OneOffTerm, type RecurringGroup, weekdaysLabel } from "../terms";
import { DayPills } from "./day-pills";
import type { TermTarget } from "./term-dialog";

interface TermRowProps {
  title: string;
  hours: string;
  children?: ReactNode;
  onEdit: () => void;
  onDelete: () => void;
}

const TermRow = ({ title, hours, children, onEdit, onDelete }: TermRowProps) => (
  <li className="flex items-center gap-1 border-b border-border py-2.5 pr-2 pl-4 last:border-b-0">
    <span className="flex min-w-0 flex-1 flex-col gap-2 py-1">
      <span className="flex flex-wrap items-baseline justify-between gap-x-2.5">
        <span className="text-body font-extrabold">{title}</span>
        <span className="text-body font-bold tabular-nums">{hours}</span>
      </span>
      {children}
    </span>
    <Button
      variant="ghost"
      size="icon"
      aria-label={`Zmień termin: ${title}, ${hours}`}
      onClick={onEdit}
    >
      <Pencil className="size-4.5" aria-hidden />
    </Button>
    <Button
      variant="ghost"
      size="icon"
      aria-label={`Usuń termin: ${title}, ${hours}`}
      className="text-error-text"
      onClick={onDelete}
    >
      <Trash2 className="size-4.5" aria-hidden />
    </Button>
  </li>
);

const Section = ({
  title,
  empty,
  children,
}: {
  title: string;
  empty: string;
  children: ReactNode[];
}) => (
  <section aria-label={title} className="flex flex-col gap-2.5">
    <h2 className="text-title-3">{title}</h2>
    {children.length > 0 ? (
      <ul className="overflow-hidden rounded-lg bg-card shadow-card lg:border lg:border-border lg:shadow-none">
        {children}
      </ul>
    ) : (
      <p className="rounded-lg border-2 border-dashed border-neutral-border p-4 text-body-sm text-muted-foreground">
        {empty}
      </p>
    )}
  </section>
);

export type SavedTerm = Exclude<TermTarget, { kind: "new" }>;

interface TermsListProps {
  groups: RecurringGroup[];
  oneOffs: OneOffTerm[];
  onEdit: (term: SavedTerm) => void;
  onDelete: (term: SavedTerm) => void;
}

export const TermsList = ({ groups, oneOffs, onEdit, onDelete }: TermsListProps) => (
  <>
    <Section
      title="Co tydzień"
      empty="Nie masz jeszcze stałych terminów. Dodaj je albo skorzystaj z szybkiego startu."
    >
      {groups.map((group) => (
        <TermRow
          key={group.ids.join()}
          title={weekdaysLabel(group.weekdays)}
          hours={formatRange(group.start, group.end)}
          onEdit={() => onEdit({ kind: "recurring", group })}
          onDelete={() => onDelete({ kind: "recurring", group })}
        >
          <DayPills weekdays={group.weekdays} />
        </TermRow>
      ))}
    </Section>
    <Section
      title="Jednorazowo"
      empty="Tu pojawią się terminy na konkretny dzień, np. gdy wyjątkowo masz wolne."
    >
      {oneOffs.map((term) => (
        <TermRow
          key={term.id}
          title={formatOneOffDate(term.date)}
          hours={formatRange(term.start, term.end)}
          onEdit={() => onEdit({ kind: "one-off", term })}
          onDelete={() => onDelete({ kind: "one-off", term })}
        />
      ))}
    </Section>
  </>
);
