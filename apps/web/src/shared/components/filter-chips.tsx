import { cn } from "@/shared/lib/utils";

interface FilterChipsProps<T extends string> {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onValueChange: (value: T) => void;
}

// Design system FilterChips: one of up to four filters over a list; the chosen one is inverted.
export const FilterChips = <T extends string>({
  label,
  options,
  value,
  onValueChange,
}: FilterChipsProps<T>) => (
  <div role="group" aria-label={label} className="flex gap-1">
    {options.map(([option, text]) => (
      <button
        key={option}
        type="button"
        aria-pressed={value === option}
        className={cn(
          "h-control-md rounded-full px-4 text-button whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring",
          value === option ? "bg-foreground text-background" : "text-muted-foreground",
        )}
        onClick={() => onValueChange(option)}
      >
        {text}
      </button>
    ))}
  </div>
);
