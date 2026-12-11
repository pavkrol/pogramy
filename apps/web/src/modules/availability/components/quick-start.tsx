import { Trans } from "@lingui/react/macro";

import { useSaveRecurringWindows } from "@/api/availability/mutations";
import { DayPills } from "@/shared/components/day-pills";
import { formatRange } from "@/shared/lib/time";
import { Button } from "@/shared/ui/button";

import { QUICK_STARTS } from "../lib/windows";

export const QuickStart = ({ playerId }: { playerId: string }) => {
  const saveRecurring = useSaveRecurringWindows(playerId);

  return (
    <section className="flex flex-col gap-3 rounded-lg bg-card p-4 shadow-card lg:shadow-none">
      <h2 className="text-title-3">
        <Trans>Szybki start</Trans>
      </h2>
      <p className="text-body-sm text-muted-foreground">
        <Trans>Wybierz jeden z poniższych terminów albo dodaj własny.</Trans>
      </p>
      {QUICK_STARTS.map(({ title, weekdays, start, end, description }) => (
        <div key={title} className="flex flex-col gap-2.5 rounded-md border-2 border-border p-3.5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-body font-extrabold">{title}</h3>
            <Button
              variant="secondary"
              aria-label={`Dodaj: ${title}`}
              disabled={saveRecurring.isPending}
              onClick={() => saveRecurring.mutate({ weekdays, start, end })}
            >
              <Trans>Dodaj</Trans>
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <DayPills weekdays={weekdays} />
            <span className="text-body font-bold tabular-nums">{formatRange(start, end)}</span>
          </div>
          <p className="text-caption text-muted-foreground">{description}</p>
        </div>
      ))}
    </section>
  );
};
