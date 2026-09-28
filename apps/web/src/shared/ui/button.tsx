import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/shared/lib/utils";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full text-button whitespace-nowrap transition outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:brightness-92",
        secondary: "bg-secondary text-secondary-foreground hover:brightness-92",
        outline: "border-2 border-neutral-border bg-card text-foreground hover:bg-selected",
        ghost: "text-foreground hover:bg-selected",
        nav: "justify-start rounded-md text-foreground hover:bg-selected",
        destructive: "bg-destructive text-error-foreground hover:brightness-92",
        link: "text-foreground underline underline-offset-4",
      },
      size: {
        sm: "h-control-sm px-3.5 text-body-sm font-bold",
        md: "h-control-md px-4.5",
        lg: "h-control-lg w-full px-6 text-body font-bold",
        icon: "size-control-md",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export const Button = ({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) => (
  <ButtonPrimitive
    data-slot="button"
    className={cn(buttonVariants({ variant, size, className }))}
    {...props}
  />
);
