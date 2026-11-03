import { Radio } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";

import { cn } from "@/shared/lib/utils";

// Design system RadioGroup: one option of a short list in a form (D-086).
export const RadioGroup = ({ className, ...props }: RadioGroupPrimitive.Props) => (
  <RadioGroupPrimitive
    data-slot="radio-group"
    className={cn("flex flex-col", className)}
    {...props}
  />
);

export const RadioGroupItem = ({ className, ...props }: Radio.Root.Props) => (
  <Radio.Root
    className={cn(
      "flex size-5 shrink-0 items-center justify-center rounded-full border border-input bg-card outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background data-checked:border-2 data-checked:border-primary data-disabled:opacity-40",
      className,
    )}
    {...props}
  >
    <Radio.Indicator className="size-2.5 rounded-full bg-primary" />
  </Radio.Root>
);
