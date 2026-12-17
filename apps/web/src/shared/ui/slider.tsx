import { Slider as SliderPrimitive } from "@base-ui/react/slider";

import { cn } from "@/shared/lib/utils";

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onValueChange: (value: number) => void;
  className?: string;
}

// One thumb; the control is 44 px tall so it is easy to grab on a phone.
export const Slider = ({
  label,
  value,
  min,
  max,
  step = 0.01,
  onValueChange,
  className,
}: SliderProps) => (
  <SliderPrimitive.Root
    value={value}
    min={min}
    max={max}
    step={step}
    onValueChange={onValueChange}
    className={cn("w-full touch-none", className)}
  >
    <SliderPrimitive.Control className="flex h-11 w-full items-center">
      <SliderPrimitive.Track className="relative h-1.5 w-full rounded-full bg-neutral-border">
        <SliderPrimitive.Indicator className="rounded-full bg-primary" />
        <SliderPrimitive.Thumb
          aria-label={label}
          className="size-6 rounded-full border-2 border-primary bg-card shadow-card outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </SliderPrimitive.Track>
    </SliderPrimitive.Control>
  </SliderPrimitive.Root>
);
