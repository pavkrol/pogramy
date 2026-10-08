import { Link } from "@tanstack/react-router";
import { CalendarClock, Check, User } from "lucide-react";

import { buttonVariants } from "@/shared/ui/button";

import type { Club } from "../clubs";
import { LEVELS } from "../constants";
import type { OnboardingValues } from "../onboarding-form";

const SIDE_SUMMARY: Record<OnboardingValues["preferredSide"], string> = {
  LEFT: "lewa strona",
  RIGHT: "prawa strona",
  BOTH: "obie strony",
};

const TOURNAMENT_SUMMARY: Record<OnboardingValues["tournamentExperience"], string> = {
  NEVER: "turnieje: nie",
  A_FEW_TIMES: "turnieje: czasem",
  REGULARLY: "turnieje: regularnie",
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
          <span
            aria-hidden
            className="flex size-18 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
          >
            <Check className="size-9" strokeWidth={2.6} />
          </span>
          <h1 className="text-title-1">Jesteś w grze!</h1>
          <p className="text-body font-medium text-muted-foreground">
            Profil gotowy. Został jeden krok, najważniejszy: powiedz, kiedy zwykle masz czas. Bez
            tego nikt Cię nie znajdzie, gdy będzie szukać czwartego do gry.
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
              gra od {formatMonth(values.playingSince)} · {SIDE_SUMMARY[values.preferredSide]} ·{" "}
              {TOURNAMENT_SUMMARY[values.tournamentExperience]}
              <br />
              {clubNames}
            </span>
          </span>
        </div>
      </div>
      <div className="flex flex-col items-center gap-3.5">
        {/* The availability screen does not exist yet; the week page leads to it. */}
        <Link to="/" className={buttonVariants({ size: "lg" })}>
          <CalendarClock className="size-5" aria-hidden />
          Ustaw, kiedy grasz
        </Link>
        <Link to="/" className={buttonVariants({ variant: "link" })}>
          Rozejrzę się najpierw
        </Link>
        <p className="text-center text-caption text-muted-foreground">
          O zaproszeniach damy Ci znać mailem. Zmienisz to w ustawieniach.
        </p>
      </div>
    </div>
  );
};
