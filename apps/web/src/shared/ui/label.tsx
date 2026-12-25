import type * as React from "react";

import { cn } from "@/shared/lib/utils";

const Label = ({ className, ...props }: React.ComponentProps<"label">) => (
  <label
    data-slot="label"
    className={cn(
      "flex items-center gap-2 text-body-sm select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-40 peer-disabled:cursor-not-allowed peer-disabled:opacity-40",
      className,
    )}
    {...props}
  />
);

export { Label };
