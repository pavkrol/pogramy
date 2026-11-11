export interface RingSegment {
  value: number;
  className: string;
}

interface StatRingProps {
  segments: RingSegment[];
  size: "sm" | "md" | "lg";
  // Too few ratings to show the measure: a grey ring with „?” (D-094).
  isUnknown?: boolean;
}

const SIZES = {
  sm: { box: 22, stroke: 5, mark: 10 },
  md: { box: 36, stroke: 7, mark: 15 },
  lg: { box: 40, stroke: 7, mark: 17 },
};
const GAP = 1.5;

// Design system StatRing (D-091): the share of each answer; the numbers stay in words next to it.
export const StatRing = ({ segments, size, isUnknown = false }: StatRingProps) => {
  const { box, stroke, mark } = SIZES[size];
  const radius = (box - stroke) / 2;
  const length = 2 * Math.PI * radius;
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  const shown = isUnknown ? [] : segments.filter((segment) => segment.value > 0);
  const gap = shown.length > 1 ? GAP : 0;
  const arcs = shown.map((segment, index) => ({
    className: segment.className,
    part: (length * segment.value) / total,
    start: (length * shown.slice(0, index).reduce((sum, { value }) => sum + value, 0)) / total,
  }));
  return (
    <svg aria-hidden width={box} height={box} viewBox={`0 0 ${box} ${box}`} className="shrink-0">
      <circle
        cx={box / 2}
        cy={box / 2}
        r={radius}
        fill="none"
        strokeWidth={stroke}
        className={isUnknown ? "stroke-neutral-border" : "stroke-border"}
      />
      {isUnknown && (
        <text
          x="50%"
          y="50%"
          dominantBaseline="central"
          textAnchor="middle"
          fontSize={mark}
          fontWeight={800}
          className="fill-muted-foreground"
        >
          ?
        </text>
      )}
      {arcs.map(({ className, part, start }) => (
        <circle
          key={className}
          cx={box / 2}
          cy={box / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeDasharray={`${Math.max(part - gap, 0.1)} ${length}`}
          strokeDashoffset={-start}
          transform={`rotate(-90 ${box / 2} ${box / 2})`}
          className={className}
        />
      ))}
    </svg>
  );
};
