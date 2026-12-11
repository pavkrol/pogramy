import { Menu } from "@base-ui/react/menu";
import { t } from "@lingui/core/macro";
import { createLink } from "@tanstack/react-router";
import { Ellipsis, type LucideIcon } from "lucide-react";
import { type ComponentProps, Fragment } from "react";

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

interface MenuAction extends ActionContent {
  isDestructive?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

// D-093: the actions past the third, in a „⋯” menu that takes the place of one icon.
export const TableActionMenu = ({ actions }: { actions: MenuAction[] }) => (
  <Menu.Root>
    <Menu.Trigger aria-label={t`Więcej`} className={ACTION}>
      <Ellipsis className="size-4.5" aria-hidden />
    </Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner side="bottom" align="end" sideOffset={6} className="z-40">
        <Menu.Popup className="flex w-70 flex-col gap-1 rounded-lg bg-popover px-3.5 py-2.5 text-popover-foreground shadow-float outline-none">
          {actions.map(({ label, icon: Icon, isDestructive, disabled, onClick }, index) => (
            <Fragment key={label}>
              {index > 0 && <span aria-hidden className="h-px bg-border" />}
              <Menu.Item
                disabled={disabled}
                onClick={onClick}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-sm text-body-sm font-bold outline-none data-disabled:opacity-40 data-highlighted:bg-selected",
                  isDestructive && "text-error-text",
                )}
              >
                <Icon className="size-4.5" aria-hidden />
                {label}
              </Menu.Item>
            </Fragment>
          ))}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
);
