import { Plural, Trans } from "@lingui/react/macro";
import { Clock } from "lucide-react";

import type { FreeTime as FreeTimeEntry } from "@/api/search/queries";
import { TextLink } from "@/shared/components/text-link";
import { formatRange, toMinutes } from "@/shared/lib/time";

// D-085: free time left on the day and how many players the viewer could invite then.
export const FreeTime = ({ entry }: { entry: FreeTimeEntry }) => (
  <div className="flex flex-col gap-2">
    <span className="flex h-7.5 items-center gap-1.5 self-start rounded-full bg-secondary pr-3 pl-2.5 text-caption font-bold text-primary">
      <Clock aria-hidden className="size-4" />
      <Trans>Możesz grać {formatRange(toMinutes(entry.start), toMinutes(entry.end))}</Trans>
    </span>
    {entry.players > 0 && (
      <p className="text-caption font-medium text-muted-foreground">
        <Plural
          value={entry.players}
          one="# osoba z Twoich klubów też ma wtedy wolne."
          few="# osoby z Twoich klubów też mają wtedy wolne."
          many="# osób z Twoich klubów też ma wtedy wolne."
          other="# osoby z Twoich klubów też ma wtedy wolne."
        />{" "}
        <TextLink
          to="/search/slot"
          search={{ date: entry.date }}
          className="text-caption font-bold underline-offset-3"
        >
          <Trans>Pokaż</Trans>
        </TextLink>
      </p>
    )}
  </div>
);
