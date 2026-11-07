import { createLink } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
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

interface NavCardProps {
  // Start shows smaller tiles that report a state, one line per fact (D-085).
  size?: "md" | "lg";
  tone?: "brand" | "warning";
  description: string | string[];
}

type NavCardBodyProps = Omit<NavCardContent, "description"> & NavCardProps;

const cardClass = (size: NavCardProps["size"], className?: string) =>
  cn(CARD, "flex-1 flex-col", size === "lg" ? "gap-5 p-5 md:p-6" : "gap-3 p-4.5", className);

const NavCardBody = ({ icon, title, description, size = "lg", tone }: NavCardBodyProps) => (
  <>
    <span className="flex items-start justify-between">
      <IconTile icon={icon} tone={tone} />
      <ArrowRight className="size-5 text-muted-foreground" aria-hidden />
    </span>
    <span className={cn("flex flex-col", size === "lg" ? "gap-1" : "gap-0.5")}>
      <span className={size === "lg" ? "text-title-2" : "text-title-3"}>{title}</span>
      {[description].flat().map((line) => (
        <span
          key={line}
          className={cn(
            "text-muted-foreground",
            size === "lg" ? "text-body-sm" : "text-caption font-medium",
          )}
        >
          {line}
        </span>
      ))}
    </span>
  </>
);

const NavCardAnchor = ({
  icon,
  title,
  description,
  size = "lg",
  tone,
  className,
  ...props
}: ComponentProps<"a"> & NavCardBodyProps) => (
  <a className={cardClass(size, className)} {...props}>
    <NavCardBody icon={icon} title={title} description={description} size={size} tone={tone} />
  </a>
);

// The same tile for an action that opens on the screen instead of a new address (D-091).
export const NavCardButton = ({
  icon,
  title,
  description,
  size = "lg",
  tone,
  className,
  ...props
}: Omit<ComponentProps<"button">, "type"> & NavCardBodyProps) => (
  <button type="button" className={cardClass(size, className)} {...props}>
    <NavCardBody icon={icon} title={title} description={description} size={size} tone={tone} />
  </button>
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
