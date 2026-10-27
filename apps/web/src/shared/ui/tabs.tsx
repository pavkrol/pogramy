import { cn } from "@/shared/lib/utils";

interface TabsProps<T extends string> {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onValueChange: (value: T) => void;
}

// A pill of two or three options; the chosen one sits on a card.
export const Tabs = <T extends string>({ label, options, value, onValueChange }: TabsProps<T>) => (
  <div role="tablist" aria-label={label} className="flex rounded-full bg-selected p-1">
    {options.map(([option, text]) => (
      <button
        key={option}
        type="button"
        role="tab"
        aria-selected={value === option}
        className={cn(
          "h-10 flex-1 rounded-full text-body-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring",
          value === option ? "bg-card shadow-card" : "text-muted-foreground",
        )}
        onClick={() => onValueChange(option)}
      >
        {text}
      </button>
    ))}
  </div>
);
