import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { Check } from "lucide-react";

import { cn } from "@/shared/lib/utils";

import { STEPS } from "../constants";
import type { Step } from "../lib/onboarding-form";

export const StepProgress = ({ step }: { step: Step }) => (
  <div className="flex flex-1 flex-col gap-2">
    <span className="text-caption font-bold text-muted-foreground">
      <Trans>
        Krok {step} z {STEPS.length} · {STEPS[step - 1]?.title}
      </Trans>
    </span>
    <div
      role="progressbar"
      aria-label={t`Postęp`}
      aria-valuemin={1}
      aria-valuemax={STEPS.length}
      aria-valuenow={step}
      className="flex gap-1.5"
    >
      {STEPS.map((item, index) => (
        <span
          key={item.title}
          className={cn(
            "h-1 flex-1 rounded-full",
            index < step ? "bg-foreground" : "bg-timeline-axis",
          )}
        />
      ))}
    </div>
  </div>
);

export const StepList = ({ step }: { step: Step }) => (
  <ol aria-label={t`Kroki`} className="flex flex-col gap-5">
    {STEPS.map((item, index) => {
      const number = index + 1;
      return (
        <li
          key={item.title}
          aria-current={number === step ? "step" : undefined}
          className="flex items-start gap-3.5"
        >
          <span
            aria-hidden
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-full text-body-sm font-extrabold",
              number < step && "bg-foreground text-background",
              number === step &&
                "bg-secondary text-secondary-foreground ring-2 ring-secondary-foreground",
              number > step && "border-2 border-timeline-axis text-muted-foreground",
            )}
          >
            {number < step ? <Check className="size-4" strokeWidth={3} /> : number}
          </span>
          <span className="flex flex-col gap-0.5 pt-1">
            <span
              className={cn("text-body font-extrabold", number > step && "text-muted-foreground")}
            >
              {item.title}
            </span>
            <span className="text-body-sm font-medium text-muted-foreground">
              {item.description}
            </span>
          </span>
        </li>
      );
    })}
  </ol>
);
