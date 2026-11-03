import { Clock } from "lucide-react";

import type { FreeTime as FreeTimeEntry } from "@/api/search/queries";
import { TextLink } from "@/shared/components/text-link";
import { pluralForm } from "@/shared/lib/plural";
import { formatRange, toMinutes } from "@/shared/lib/time";

const PEOPLE = { one: "osoba", few: "osoby", many: "osób" };
const HAVE = { one: "ma", few: "mają", many: "ma" };

// D-085: free time left on the day and how many players the viewer could invite then.
export const FreeTime = ({ entry }: { entry: FreeTimeEntry }) => (
  <div className="flex flex-col gap-2">
    <span className="flex h-7.5 items-center gap-1.5 self-start rounded-full bg-secondary pr-3 pl-2.5 text-caption font-bold text-primary">
      <Clock aria-hidden className="size-4" />
      Możesz grać {formatRange(toMinutes(entry.start), toMinutes(entry.end))}
    </span>
    {entry.players > 0 && (
      <p className="text-caption font-medium text-muted-foreground">
        {entry.players} {pluralForm(entry.players, PEOPLE)} z Twoich klubów też{" "}
        {pluralForm(entry.players, HAVE)} wtedy wolne.{" "}
        <TextLink
          to="/search/slot"
          search={{ date: entry.date, isWholeDay: true }}
          className="text-caption font-bold underline-offset-3"
        >
          Pokaż
        </TextLink>
      </p>
    )}
  </div>
);
