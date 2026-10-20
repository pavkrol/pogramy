import { formatRange, type Interval } from "@/shared/lib/time";

const place = (interval: Interval, scale: Interval) => ({
  left: `${((interval.start - scale.start) / (scale.end - scale.start)) * 100}%`,
  width: `${((interval.end - interval.start) / (scale.end - scale.start)) * 100}%`,
});

const Track = ({ free, slot, scale }: { free?: Interval; slot: Interval; scale: Interval }) => (
  <span aria-hidden className="relative block h-2 rounded-full bg-availability-track">
    {free && (
      <span
        className="absolute inset-y-0 rounded-full bg-availability-free"
        style={place(free, scale)}
      />
    )}
    <span
      className="absolute inset-y-0 rounded-full bg-availability-slot"
      style={place(slot, scale)}
    />
  </span>
);

interface AvailabilityBarProps {
  free: Interval;
  slot: Interval;
  scale: Interval;
}

export const AvailabilityBar = ({ free, slot, scale }: AvailabilityBarProps) => (
  <span role="img" aria-label={`Wolne ${formatRange(free.start, free.end)}`} className="block">
    <Track free={free} slot={slot} scale={scale} />
  </span>
);

const hoursOf = (scale: Interval) =>
  Array.from(
    { length: (scale.end - scale.start) / 60 + 1 },
    (_, index) => scale.start / 60 + index,
  );

interface SlotScaleProps {
  slot: Interval;
  scale: Interval;
  label: string;
}

export const SlotScale = ({ slot, scale, label }: SlotScaleProps) => (
  <div className="flex flex-col gap-1.5 rounded-lg bg-card px-3.5 py-3 shadow-card">
    <span
      aria-hidden
      className="flex justify-between text-caption text-muted-foreground tabular-nums"
    >
      {hoursOf(scale).map((hour) => (
        <span key={hour}>{hour}</span>
      ))}
    </span>
    <Track slot={slot} scale={scale} />
    <span className="text-body-sm">{label}</span>
  </div>
);
