import { Trans } from "@lingui/react/macro";
import { Check } from "lucide-react";
import { type UseFormReturn, useFormState } from "react-hook-form";

import { FieldError } from "@/shared/ui/field";

import { LEVELS } from "../constants";
import type { OnboardingValues } from "../lib/onboarding-form";

export const LevelStep = ({ form }: { form: UseFormReturn<OnboardingValues> }) => {
  const error = useFormState({ control: form.control, name: "level" }).errors.level;

  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-lg bg-selected px-4 py-3.5 text-body-sm">
        <Trans>
          <b>Pasuje tylko część zdań?</b> Wybierz kartę, na której zgadza się najwięcej. Nie grasz w
          wydarzeniach? Patrz tylko na grę. Wahasz się? Wybierz niższy, po pierwszej grze partner
          powie, czy pasuje.
        </Trans>
      </p>
      <FieldError id="level-error" errors={[error]} />
      <fieldset
        className="flex flex-col gap-3"
        aria-describedby={error ? "level-error" : undefined}
        aria-invalid={Boolean(error)}
      >
        <legend className="sr-only">
          <Trans>Poziom</Trans>
        </legend>
        {LEVELS.map((level) => (
          <label
            key={level.value}
            className="group relative flex flex-col gap-2.5 rounded-lg border-2 border-transparent bg-card p-4 shadow-card transition has-checked:border-secondary-foreground has-checked:bg-secondary has-checked:shadow-none has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background lg:border-border lg:shadow-none"
          >
            <input
              type="radio"
              value={level.value}
              className="sr-only"
              {...form.register("level")}
            />
            <span className="flex items-center gap-2.5">
              <span className="min-w-13 rounded-full bg-secondary px-2.5 py-1 text-center text-body-sm font-extrabold text-secondary-foreground group-has-checked:bg-card">
                {level.code}
              </span>
              <span className="flex-1 text-body-lg font-extrabold">{level.title}</span>
              <span
                aria-hidden
                className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-input group-has-checked:border-secondary-foreground group-has-checked:bg-secondary-foreground"
              >
                <Check
                  className="hidden size-4 text-secondary group-has-checked:block"
                  strokeWidth={3}
                />
              </span>
            </span>
            <ul className="flex flex-col gap-1.5 text-body-sm">
              {level.points.map((point) => (
                <li key={point} className="flex gap-2.5">
                  <span
                    aria-hidden
                    className="mt-2 size-1.5 shrink-0 rounded-full bg-muted-foreground"
                  />
                  {point}
                </li>
              ))}
            </ul>
          </label>
        ))}
      </fieldset>
    </div>
  );
};
