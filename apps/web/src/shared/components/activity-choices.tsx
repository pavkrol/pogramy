import { Trans } from "@lingui/react/macro";
import { Check } from "lucide-react";
import type { UseFormRegisterReturn } from "react-hook-form";

import { type Activity, ACTIVITY_DESCRIPTIONS, ACTIVITY_LABELS } from "@/shared/lib/player";
import { FieldError } from "@/shared/ui/field";

const ACTIVITIES = Object.keys(ACTIVITY_LABELS).filter(
  (activity): activity is Activity => activity in ACTIVITY_LABELS,
);

interface ActivityChoicesProps {
  error?: { message?: string };
  // The same name on every checkbox, so the form keeps the checked values as a list.
  registration: UseFormRegisterReturn;
}

// D-093: optional, any of them.
export const ActivityChoices = ({ error, registration }: ActivityChoicesProps) => (
  <fieldset
    className="flex flex-col gap-2"
    aria-describedby={error ? "activities-error" : undefined}
    aria-invalid={Boolean(error)}
  >
    <legend className="mb-2 text-body-sm font-bold">
      <Trans>
        Jakiego rodzaju aktywności Cię interesują?{" "}
        <span className="text-muted-foreground">(opcjonalnie)</span>
      </Trans>
    </legend>
    {ACTIVITIES.map((activity) => (
      <label
        key={activity}
        className="group flex min-h-15 items-center gap-3 rounded-md border border-input bg-card px-4 py-2.5 transition has-checked:border-2 has-checked:border-secondary-foreground has-checked:bg-secondary has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background"
      >
        <input type="checkbox" value={activity} className="sr-only" {...registration} />
        <span
          aria-hidden
          className="flex size-5.5 shrink-0 items-center justify-center rounded-xs border border-input bg-card group-has-checked:border-0 group-has-checked:bg-secondary-foreground"
        >
          <Check
            className="hidden size-3.5 text-secondary group-has-checked:block"
            strokeWidth={3}
          />
        </span>
        <span className="flex flex-1 flex-col gap-0.5">
          <span className="text-body-sm font-bold group-has-checked:text-secondary-foreground">
            {ACTIVITY_LABELS[activity]}
          </span>
          <span className="text-caption text-muted-foreground">
            {ACTIVITY_DESCRIPTIONS[activity]}
          </span>
        </span>
      </label>
    ))}
    <FieldError id="activities-error" errors={[error]} />
  </fieldset>
);
