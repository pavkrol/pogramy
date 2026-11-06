import { Link, type LinkProps } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

const LIST = "flex rounded-full bg-tabs-track p-1";
const OPTION =
  "flex h-10 items-center justify-center gap-2 rounded-full text-body-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring";

const optionState = (isSelected: boolean) =>
  isSelected ? "bg-card shadow-card" : "text-muted-foreground";

interface TabsProps<T extends string> {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onValueChange: (value: T) => void;
}

// A pill of two or three options; the chosen one sits on a card.
export const Tabs = <T extends string>({ label, options, value, onValueChange }: TabsProps<T>) => (
  <div role="tablist" aria-label={label} className={LIST}>
    {options.map(([option, text]) => (
      <button
        key={option}
        type="button"
        role="tab"
        aria-selected={value === option}
        className={cn(OPTION, "flex-1", optionState(value === option))}
        onClick={() => onValueChange(option)}
      >
        {text}
      </button>
    ))}
  </div>
);

interface TabLinksProps {
  label: string;
  links: readonly { to: LinkProps["to"]; text: string; badge?: ReactNode }[];
  current: LinkProps["to"];
}

// The same pill for sections with their own address (D-087).
export const TabLinks = ({ label, links, current }: TabLinksProps) => (
  <nav aria-label={label} className={cn(LIST, "gap-1 self-start")}>
    {links.map(({ to, text, badge }) => (
      <Link
        key={to}
        to={to}
        aria-current={to === current ? "page" : undefined}
        className={cn(OPTION, "px-5", optionState(to === current))}
      >
        {text}
        {badge}
      </Link>
    ))}
  </nav>
);
