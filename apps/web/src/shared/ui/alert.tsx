import { cva, type VariantProps } from "class-variance-authority";
import { CircleCheck, CircleMinus, CircleX, Info, TriangleAlert } from "lucide-react";
import type * as React from "react";

import { cn } from "@/shared/lib/utils";

const alertVariants = cva(
  "group/alert relative grid w-full gap-0.5 rounded-lg border px-4 py-3.5 text-left text-body-sm has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-3 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg:not([class*='size-'])]:size-5 *:data-[slot=alert-description]:text-foreground",
  {
    variants: {
      tone: {
        success: "border-success-border bg-success-subtle text-success-text",
        info: "border-info-border bg-info-subtle text-info-text",
        warning: "border-warning-border bg-warning-subtle text-warning-text",
        error: "border-error-border bg-error-subtle text-error-text",
        neutral: "border-neutral-border bg-neutral-subtle text-neutral-text",
      },
    },
    defaultVariants: { tone: "info" },
  },
);

const toneIcons = {
  success: CircleCheck,
  info: Info,
  warning: TriangleAlert,
  error: CircleX,
  neutral: CircleMinus,
};

const Alert = ({
  className,
  tone,
  children,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) => {
  const Icon = toneIcons[tone ?? "info"];

  return (
    <div
      data-slot="alert"
      role={tone === "error" ? "alert" : "status"}
      className={cn(alertVariants({ tone }), className)}
      {...props}
    >
      <Icon aria-hidden />
      {children}
    </div>
  );
};

const AlertTitle = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="alert-title"
    className={cn(
      "text-button group-has-[>svg]/alert:col-start-2 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground",
      className,
    )}
    {...props}
  />
);

const AlertDescription = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="alert-description"
    className={cn(
      "text-body-sm text-balance text-foreground md:text-pretty [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4",
      className,
    )}
    {...props}
  />
);

const AlertAction = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div data-slot="alert-action" className={cn("absolute top-2 right-2", className)} {...props} />
);

export { Alert, AlertAction, AlertDescription, AlertTitle };
