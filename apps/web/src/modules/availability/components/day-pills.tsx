import { SHORT_WEEKDAYS } from "@/shared/lib/dates";
import { cn } from "@/shared/lib/utils";

export const DayPills = ({ weekdays, className }: { weekdays: number[]; className?: string }) => (
  <span aria-hidden className={cn("flex flex-wrap gap-1", className)}>
    {SHORT_WEEKDAYS.map((label, index) => (
      <span
        key={label}
        className={cn(
          "flex size-7 items-center justify-center rounded-full text-caption font-bold",
          weekdays.includes(index + 1)
            ? "bg-availability-free text-foreground"
            : "text-muted-foreground ring-1 ring-border ring-inset",
        )}
      >
        {label}
      </span>
    ))}
  </span>
);
