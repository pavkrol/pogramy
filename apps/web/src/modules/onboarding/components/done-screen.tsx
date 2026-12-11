import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { Link } from "@tanstack/react-router";
import { CalendarClock, User } from "lucide-react";

import type { Club } from "@/api/clubs/queries";
import { Image } from "@/shared/components/image";
import { buttonVariants } from "@/shared/ui/button";

import { LEVELS } from "../constants";
import type { OnboardingValues } from "../lib/onboarding-form";

const SIDE_SUMMARY: Record<OnboardingValues["preferredSide"], string> = {
  get LEFT() {
    return t`lewa strona`;
  },
  get RIGHT() {
    return t`prawa strona`;
  },
  get BOTH() {
    return t`obie strony`;
  },
};

const formatMonth = (date: string) => {
  const [year, month] = date.split("-");
  return `${month}.${year}`;
};

interface DoneScreenProps {
  values: OnboardingValues;
  clubs: Club[];
}

export const DoneScreen = ({ values, clubs }: DoneScreenProps) => {
  const level = LEVELS.find((item) => item.value === values.level);
  const clubNames = clubs
    .filter((club) => values.clubIds.includes(club.id))
    .map((club) => club.name)
    .join(", ");

  return (
    <div className="flex flex-1 flex-col justify-between gap-6 md:justify-center md:gap-10 lg:gap-7">
      <div className="flex flex-col gap-7">
        <div className="flex flex-col items-center gap-3.5 text-center">
          <Image name="onboardingDone" className="w-50" />
          <h1 className="text-title-1">
            <Trans>Jesteś w grze!</Trans>
          </h1>
          <p className="text-body font-medium text-muted-foreground">
            <Trans>
              Profil gotowy. Został jeden krok, najważniejszy: powiedz, kiedy zwykle masz czas. Bez
              tego nikt Cię nie znajdzie, gdy będzie szukać czwartego do gry.
            </Trans>
          </p>
        </div>
        <div className="flex items-center gap-3.5 rounded-lg bg-card p-4 shadow-card lg:border lg:border-border lg:shadow-none">
          <span
            aria-hidden
            className="flex size-13 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
          >
            <User className="size-6.5" />
          </span>
          <span className="flex min-w-0 flex-col gap-1">
            <span className="flex items-center gap-2">
              <span className="text-body-lg font-extrabold">{values.displayName}</span>
              {level && (
                <span className="rounded-full bg-secondary px-2 py-0.5 text-caption font-extrabold text-secondary-foreground">
                  {level.code}
                </span>
              )}
            </span>
            <span className="text-body-sm font-medium text-muted-foreground">
              <Trans>
                gra od {formatMonth(values.playingSince)} · {SIDE_SUMMARY[values.preferredSide]}
                <br />
                {clubNames}
              </Trans>
            </span>
          </span>
        </div>
      </div>
      <div className="flex flex-col items-center gap-3.5">
        <Link to="/availability" className={buttonVariants({ size: "lg" })}>
          <CalendarClock className="size-5" aria-hidden />
          <Trans>Ustaw, kiedy grasz</Trans>
        </Link>
        <Link to="/" className={buttonVariants({ variant: "link" })}>
          <Trans>Rozejrzę się najpierw</Trans>
        </Link>
        <p className="text-center text-caption text-muted-foreground">
          <Trans>O zaproszeniach damy Ci znać mailem. Zmienisz to w ustawieniach.</Trans>
        </p>
      </div>
    </div>
  );
};
