import { formatRange } from "@/shared/availability/time";
import { cn } from "@/shared/lib/utils";

import { BAR_FROM, BAR_TO, type Interval } from "../schedule";

const position = (minutes: number) => `${((minutes - BAR_FROM) / (BAR_TO - BAR_FROM)) * 100}%`;

const GRID_HOURS = [12, 18];
const SCALE_HOURS = [6, 12, 18, 24];

export const HourScale = () => (
  <div aria-hidden className="flex gap-3">
    <span className="w-10 shrink-0" />
    <span className="relative h-3.5 flex-1 text-caption font-semibold text-muted-foreground">
      {SCALE_HOURS.map((hour, index) => (
        <span
          key={hour}
          className={cn(
            "absolute",
            index === SCALE_HOURS.length - 1 && "-translate-x-full",
            index > 0 && index < SCALE_HOURS.length - 1 && "-translate-x-1/2",
          )}
          style={{ left: position(hour * 60) }}
        >
          {hour}
        </span>
      ))}
    </span>
  </div>
);

export const DayBar = ({ free }: { free: Interval[] }) => (
  <span
    role="img"
    aria-label={
      free.length > 0
        ? `Możesz grać: ${free.map((interval) => formatRange(interval.start, interval.end)).join(", ")}`
        : "Brak terminów"
    }
    className="relative block h-7 rounded-sm bg-availability-track"
  >
    {GRID_HOURS.map((hour) => (
      <span
        key={hour}
        aria-hidden
        className="absolute inset-y-0 w-px bg-border"
        style={{ left: position(hour * 60) }}
      />
    ))}
    {free.map((interval) => (
      <span
        key={interval.start}
        aria-hidden
        className="absolute inset-y-1 rounded-sm bg-availability-free"
        style={{
          left: position(interval.start),
          width: `${((interval.end - interval.start) / (BAR_TO - BAR_FROM)) * 100}%`,
        }}
      />
    ))}
  </span>
);

export const Legend = () => (
  <ul className="flex flex-wrap gap-x-4 gap-y-2 text-caption font-semibold text-muted-foreground">
    <li className="flex items-center gap-1.5">
      <span aria-hidden className="h-2.5 w-4.5 rounded-sm bg-availability-free" />
      Możesz grać
    </li>
    <li className="flex items-center gap-1.5">
      <span aria-hidden className="h-2.5 w-4.5 rounded-sm bg-availability-slot" />
      Umówiona gra
    </li>
    <li className="flex items-center gap-1.5">
      <span aria-hidden className="h-2.5 w-4.5 rounded-sm border-2 border-pending-border bg-card" />
      Zaproszenie
    </li>
  </ul>
);
