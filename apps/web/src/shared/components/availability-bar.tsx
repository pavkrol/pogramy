import { DAY_FIRST_MINUTE, DAY_LAST_MINUTE } from "@pogramy/validation";

import { type Interval } from "@/shared/lib/time";
import { cn } from "@/shared/lib/utils";

// The same 6–24 scale on every bar, as in Terminarz, so bars of different players compare.
const SPAN = DAY_LAST_MINUTE - DAY_FIRST_MINUTE;
const TICK_HOURS = [6, 12, 18, 24];

const position = (minutes: number) => `${((minutes - DAY_FIRST_MINUTE) / SPAN) * 100}%`;

const place = (interval: Interval) => ({
  left: position(interval.start),
  width: `${((interval.end - interval.start) / SPAN) * 100}%`,
});

interface AvailabilityBarProps {
  free: Interval[];
  slot?: Interval;
}

// Decoration for the free hours the card already states as text.
export const AvailabilityBar = ({ free, slot }: AvailabilityBarProps) => (
  <span aria-hidden className="flex flex-col gap-1">
    <span className="relative block h-2 rounded-full bg-availability-track">
      {free.map((interval) => (
        <span
          key={interval.start}
          className="absolute inset-y-0 rounded-full bg-availability-free"
          style={place(interval)}
        />
      ))}
      {slot && (
        <span
          className="absolute inset-y-0 rounded-full bg-availability-slot"
          style={place(slot)}
        />
      )}
    </span>
    <span className="relative block h-3.5 text-caption text-muted-foreground tabular-nums">
      {TICK_HOURS.map((hour, index) => (
        <span
          key={hour}
          className={cn(
            "absolute",
            index > 0 && index < TICK_HOURS.length - 1 && "-translate-x-1/2",
            index === TICK_HOURS.length - 1 && "-translate-x-full",
          )}
          style={{ left: position(hour * 60) }}
        >
          {hour}
        </span>
      ))}
    </span>
  </span>
);
