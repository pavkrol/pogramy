import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import { buttonVariants } from "@/shared/ui/button";

import { MAX_WEEKS_AHEAD } from "../lib/schedule";

const ARROW = cn(buttonVariants({ variant: "outline", size: "icon" }), "border-0 shadow-card");

interface WeekSwitcherProps {
  offset: number;
  range: string;
  label: string;
}

export const WeekSwitcher = ({ offset, range, label }: WeekSwitcherProps) => (
  <div className="flex items-center justify-between gap-2">
    {offset > 0 ? (
      <Link
        to="/"
        search={offset > 1 ? { week: offset - 1 } : {}}
        aria-label="Poprzedni tydzień"
        className={ARROW}
      >
        <ChevronLeft className="size-5" aria-hidden />
      </Link>
    ) : (
      <span aria-hidden className={cn(ARROW, "opacity-40")}>
        <ChevronLeft className="size-5" />
      </span>
    )}
    <p aria-live="polite" className="flex flex-col items-center text-center">
      <span className="text-body font-extrabold">{range}</span>
      <span className="text-caption font-semibold text-muted-foreground">{label}</span>
    </p>
    {offset < MAX_WEEKS_AHEAD ? (
      <Link to="/" search={{ week: offset + 1 }} aria-label="Następny tydzień" className={ARROW}>
        <ChevronRight className="size-5" aria-hidden />
      </Link>
    ) : (
      <span aria-hidden className={cn(ARROW, "opacity-40")}>
        <ChevronRight className="size-5" />
      </span>
    )}
  </div>
);
