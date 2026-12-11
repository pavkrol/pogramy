import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker, type DayPickerProps } from "react-day-picker";
import { enGB, pl } from "react-day-picker/locale";

import { useLocale } from "@/shared/hooks/use-locale";
import { cn } from "@/shared/lib/utils";
import { buttonVariants } from "@/shared/ui/button";

const NAV_BUTTON = cn(buttonVariants({ variant: "ghost", size: "icon" }), "disabled:opacity-30");

const Chevron = ({ orientation }: { orientation?: "left" | "right" | "up" | "down" }) =>
  orientation === "left" ? (
    <ChevronLeft className="size-5" aria-hidden />
  ) : (
    <ChevronRight className="size-5" aria-hidden />
  );

// Month and weekday names in the active language, weeks from Monday, styled with the design tokens.
export const Calendar = ({ className, classNames, ...props }: DayPickerProps) => (
  <DayPicker
    locale={useLocale() === "en" ? enGB : pl}
    weekStartsOn={1}
    showOutsideDays
    className={cn("w-full", className)}
    classNames={{
      months: "relative",
      month: "flex flex-col gap-2",
      month_caption: "flex h-11 items-center justify-center",
      caption_label: "text-body font-extrabold first-letter:uppercase",
      nav: "absolute inset-x-0 top-0 flex items-center justify-between",
      button_previous: NAV_BUTTON,
      button_next: NAV_BUTTON,
      month_grid: "w-full border-collapse",
      weekdays: "flex",
      weekday: "flex-1 pb-1 text-caption font-bold text-muted-foreground uppercase",
      week: "flex",
      day: "flex flex-1 items-center justify-center p-0.5",
      day_button:
        "flex aspect-square w-full max-w-11 items-center justify-center rounded-full text-body font-semibold tabular-nums outline-none hover:bg-selected focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none",
      selected: "*:bg-foreground *:text-background *:hover:bg-foreground",
      today: "*:font-extrabold not-data-selected:*:text-timeline-dot",
      outside: "text-muted-foreground",
      disabled: "opacity-30",
      hidden: "invisible",
      ...classNames,
    }}
    components={{ Chevron }}
    {...props}
  />
);
