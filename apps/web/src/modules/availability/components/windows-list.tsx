import { t } from "@lingui/core/macro";
import { Pencil, Trash2 } from "lucide-react";
import type { ReactNode } from "react";

import { DayPills } from "@/shared/components/day-pills";
import { formatDayWithDate } from "@/shared/lib/dates";
import { weekdaysLabel } from "@/shared/lib/recurring";
import { formatRange } from "@/shared/lib/time";
import { Button } from "@/shared/ui/button";

import { type OneOffWindowItem, type RecurringGroup } from "../lib/windows";
import type { WindowTarget } from "./window-dialog";

interface WindowRowProps {
  title: string;
  hours: string;
  children?: ReactNode;
  onEdit: () => void;
  onDelete: () => void;
}

const WindowRow = ({ title, hours, children, onEdit, onDelete }: WindowRowProps) => (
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
      aria-label={t`Zmień termin: ${title}, ${hours}`}
      onClick={onEdit}
    >
      <Pencil className="size-4.5" aria-hidden />
    </Button>
    <Button
      variant="ghost"
      size="icon"
      aria-label={t`Usuń termin: ${title}, ${hours}`}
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

export type SavedWindow = Exclude<WindowTarget, { kind: "new" }>;

interface WindowsListProps {
  groups: RecurringGroup[];
  oneOffs: OneOffWindowItem[];
  onEdit: (saved: SavedWindow) => void;
  onDelete: (saved: SavedWindow) => void;
}

export const WindowsList = ({ groups, oneOffs, onEdit, onDelete }: WindowsListProps) => (
  <>
    <Section
      title={t`Co tydzień`}
      empty={t`Nie masz jeszcze stałych terminów. Dodaj je albo skorzystaj z szybkiego startu.`}
    >
      {groups.map((group) => (
        <WindowRow
          key={group.ids.join()}
          title={weekdaysLabel(group.weekdays)}
          hours={formatRange(group.start, group.end)}
          onEdit={() => onEdit({ kind: "recurring", group })}
          onDelete={() => onDelete({ kind: "recurring", group })}
        >
          <DayPills weekdays={group.weekdays} />
        </WindowRow>
      ))}
    </Section>
    <Section
      title={t`Jednorazowo`}
      empty={t`Tu pojawią się terminy na konkretny dzień, np. gdy wyjątkowo masz wolne.`}
    >
      {oneOffs.map((oneOff) => (
        <WindowRow
          key={oneOff.id}
          title={formatDayWithDate(oneOff.date)}
          hours={formatRange(oneOff.start, oneOff.end)}
          onEdit={() => onEdit({ kind: "one-off", oneOff })}
          onDelete={() => onDelete({ kind: "one-off", oneOff })}
        />
      ))}
    </Section>
  </>
);
