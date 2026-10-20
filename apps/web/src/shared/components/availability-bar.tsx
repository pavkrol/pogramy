import { formatRange, type Interval } from "@/shared/lib/time";
import { cn } from "@/shared/lib/utils";

const position = (minutes: number, scale: Interval) =>
  `${((minutes - scale.start) / (scale.end - scale.start)) * 100}%`;

const place = (interval: Interval, scale: Interval) => ({
  left: position(interval.start, scale),
  width: `${((interval.end - interval.start) / (scale.end - scale.start)) * 100}%`,
});

interface TrackProps {
  free?: Interval[];
  slot?: Interval;
  scale: Interval;
}

const Track = ({ free = [], slot, scale }: TrackProps) => (
  <span aria-hidden className="relative block h-2 rounded-full bg-availability-track">
    {free.map((interval) => (
      <span
        key={interval.start}
        className="absolute inset-y-0 rounded-full bg-availability-free"
        style={place(interval, scale)}
      />
    ))}
    {slot && (
      <span
        className="absolute inset-y-0 rounded-full bg-availability-slot"
        style={place(slot, scale)}
      />
    )}
  </span>
);

interface AvailabilityBarProps {
  free: Interval[];
  slot?: Interval;
  scale: Interval;
}

export const AvailabilityBar = ({ free, slot, scale }: AvailabilityBarProps) => (
  <span
    role="img"
    aria-label={`Wolne ${free.map((interval) => formatRange(interval.start, interval.end)).join(", ")}`}
    className="block"
  >
    <Track free={free} slot={slot} scale={scale} />
  </span>
);

// Every hour on a short scale; every 2 or 3 hours when a whole day would crowd the labels.
const hoursOf = (scale: Interval) => {
  const span = (scale.end - scale.start) / 60;
  const step = span <= 8 ? 1 : span <= 12 ? 2 : 3;
  return Array.from(
    { length: Math.floor(span / step) + 1 },
    (_, index) => scale.start / 60 + index * step,
  );
};

interface SlotScaleProps {
  slot?: Interval;
  scale: Interval;
  label: string;
}

export const SlotScale = ({ slot, scale, label }: SlotScaleProps) => {
  const hours = hoursOf(scale);
  return (
    <div className="flex flex-col gap-1.5 rounded-lg bg-card px-3.5 py-3 shadow-card">
      <span aria-hidden className="relative block h-4.5 text-caption text-muted-foreground">
        {hours.map((hour, index) => (
          <span
            key={hour}
            className={cn(
              "absolute tabular-nums",
              index > 0 && hour * 60 < scale.end && "-translate-x-1/2",
              hour * 60 === scale.end && "-translate-x-full",
            )}
            style={{ left: position(hour * 60, scale) }}
          >
            {hour}
          </span>
        ))}
      </span>
      <Track slot={slot} scale={scale} />
      <span className="text-body-sm">{label}</span>
    </div>
  );
};
