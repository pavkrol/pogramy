import { createLink } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, ChevronRight } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";

const CARD =
  "flex rounded-xl bg-card text-left text-foreground shadow-card outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

// Design system: a brand tile, or a status tile when the card reports a state.
const IconTile = ({
  icon: Icon,
  tone = "brand",
}: {
  icon: LucideIcon;
  tone?: "brand" | "warning";
}) => (
  <span
    aria-hidden
    className={cn(
      "flex size-12 shrink-0 items-center justify-center rounded-md",
      tone === "warning" ? "bg-warning-subtle text-warning-text" : "bg-selected text-primary",
    )}
  >
    <Icon className="size-6" />
  </span>
);

interface NavCardContent {
  icon: LucideIcon;
  title: string;
  description: string;
}

const NavCardAnchor = ({
  icon,
  title,
  description,
  className,
  ...props
}: ComponentProps<"a"> & NavCardContent) => (
  <a className={cn(CARD, "flex-1 flex-col gap-5 p-5 md:p-6", className)} {...props}>
    <span className="flex items-start justify-between">
      <IconTile icon={icon} />
      <ArrowRight className="size-5 text-muted-foreground" aria-hidden />
    </span>
    <span className="flex flex-col gap-1">
      <span className="text-title-2">{title}</span>
      <span className="text-body-sm text-muted-foreground">{description}</span>
    </span>
  </a>
);

export const NavCard = createLink(NavCardAnchor);

export const NavRow = ({
  icon,
  title,
  description,
  onClick,
}: NavCardContent & { onClick: () => void }) => (
  <button type="button" className={cn(CARD, "items-center gap-3.5 px-4.5 py-4")} onClick={onClick}>
    <IconTile icon={icon} />
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-body-lg">{title}</span>
      <span className="text-caption text-muted-foreground">{description}</span>
    </span>
    <ArrowRight className="size-5 text-muted-foreground" aria-hidden />
  </button>
);

const NavRowAnchor = ({
  icon,
  title,
  description,
  className,
  ...props
}: ComponentProps<"a"> & NavCardContent) => (
  <a className={cn(CARD, "items-center gap-3.5 px-4.5 py-4", className)} {...props}>
    <IconTile icon={icon} tone="warning" />
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-body-lg">{title}</span>
      <span className="text-caption text-muted-foreground">{description}</span>
    </span>
    <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
  </a>
);

// A state row that links to its section, e.g. invitations waiting for an answer in Terminarz.
export const NavRowLink = createLink(NavRowAnchor);
