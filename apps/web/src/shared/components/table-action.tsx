import { createLink } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/utils";
import { Tooltip } from "@/shared/ui/tooltip";

// D-087: up to three actions per row show as icons; the name is in the tooltip and aria-label.
const ACTION =
  "flex size-8.5 items-center justify-center rounded-full outline-none hover:bg-selected focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40";

interface ActionContent {
  label: string;
  icon: LucideIcon;
}

export const TableAction = ({
  label,
  icon: Icon,
  className,
  ...props
}: ComponentProps<"button"> & ActionContent) => {
  const button = (
    <button type="button" aria-label={label} className={cn(ACTION, className)} {...props}>
      <Icon className="size-4.5" aria-hidden />
    </button>
  );
  return props.disabled ? button : <Tooltip label={label}>{button}</Tooltip>;
};

const ActionAnchor = ({
  label,
  icon: Icon,
  className,
  ...props
}: ComponentProps<"a"> & ActionContent) => (
  <Tooltip label={label}>
    <a aria-label={label} className={cn(ACTION, className)} {...props}>
      <Icon className="size-4.5" aria-hidden />
    </a>
  </Tooltip>
);

export const TableActionLink = createLink(ActionAnchor);
