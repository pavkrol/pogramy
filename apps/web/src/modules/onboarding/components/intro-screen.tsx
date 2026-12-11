import { Trans } from "@lingui/react/macro";

import { Button } from "@/shared/ui/button";

import { STEPS } from "../constants";

interface IntroScreenProps {
  name: string;
  onStart: () => void;
}

export const IntroScreen = ({ name, onStart }: IntroScreenProps) => (
  <div className="flex flex-1 flex-col justify-between gap-8 md:justify-center lg:gap-7">
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-3">
        <h1 className="text-title-1">
          <Trans>Cześć, {name}!</Trans>
        </h1>
        <p className="text-body font-medium text-muted-foreground">
          <Trans>
            Zanim zaczniesz szukać graczy, uzupełnij profil. Inni zobaczą, jak grasz, a my będziemy
            wiedzieć, w których klubach Cię pokazać.
          </Trans>
        </p>
      </div>
      <ol className="flex flex-col gap-3 rounded-lg bg-card p-5 shadow-card lg:border lg:border-border lg:shadow-none">
        {STEPS.map((item, index) => (
          <li key={item.title} className="flex items-start gap-3.5">
            <span
              aria-hidden
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-body-sm font-extrabold text-secondary-foreground"
            >
              {index + 1}
            </span>
            <span className="flex flex-col gap-0.5 pt-1">
              <span className="text-body font-extrabold">{item.title}</span>
              <span className="text-body-sm font-medium text-muted-foreground">
                {item.description}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </div>
    <div className="flex flex-col items-center gap-3">
      <Button size="lg" className="shadow-float lg:shadow-none" onClick={onStart}>
        <Trans>Zaczynamy</Trans>
      </Button>
      <p className="text-caption text-muted-foreground">
        <Trans>Zajmie to około minuty.</Trans>
      </p>
    </div>
  </div>
);
