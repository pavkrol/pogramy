import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import type { FormEvent } from "react";

import { clubsQuery } from "@/shared/clubs/clubs-query";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import { AboutStep } from "../components/about-step";
import { ClubsStep } from "../components/clubs-step";
import { DoneScreen } from "../components/done-screen";
import { IntroScreen } from "../components/intro-screen";
import { LevelStep } from "../components/level-step";
import { OnboardingLayout } from "../components/onboarding-layout";
import { StepProgress } from "../components/step-progress";
import { useOnboardingForm } from "../hooks";
import type { Step } from "../onboarding-form";

const TITLES: Record<Step, { title: string; description: string }> = {
  1: {
    title: "Kilka słów o Tobie",
    description: "Zajmie to minutę. Wszystko zmienisz później w profilu.",
  },
  2: {
    title: "Na jakim poziomie grasz?",
    description: "Wybierz opis, który najbardziej do Ciebie pasuje.",
  },
  3: {
    title: "Gdzie zwykle grasz?",
    description: "Zaznacz kluby, w których bywasz. Tam poszukamy Ci graczy.",
  },
};

const NEXT_LABEL: Record<Step, string> = { 1: "Dalej", 2: "Dalej", 3: "No to pogramy!" };

const SAVE_FAILED = "Nie udało się zapisać profilu. Sprawdź połączenie i spróbuj ponownie.";

export const OnboardingPage = ({ playerId }: { playerId: string }) => {
  const { data: clubs } = useSuspenseQuery(clubsQuery);
  const onboarding = useOnboardingForm(playerId);
  const { form, step, titleRef } = onboarding;

  if (onboarding.completed || !onboarding.started) {
    return (
      <OnboardingLayout playerId={playerId}>
        <div className="flex flex-1 flex-col pt-6 pb-5 md:pt-0 lg:pb-0">
          {onboarding.completed ? (
            <DoneScreen values={onboarding.completed} clubs={clubs} />
          ) : (
            <IntroScreen name={onboarding.name} onStart={onboarding.start} />
          )}
        </div>
      </OnboardingLayout>
    );
  }

  const { title, description } = TITLES[step];
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void onboarding.next();
  };

  return (
    <OnboardingLayout
      playerId={playerId}
      step={step}
      mobileHeader={
        <>
          {step > 1 && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Wstecz"
              className="-ml-2.5"
              onClick={onboarding.back}
            >
              <ChevronLeft className="size-6" aria-hidden />
            </Button>
          )}
          <StepProgress step={step} />
        </>
      }
    >
      <form className="flex flex-1 flex-col" onSubmit={onSubmit} noValidate>
        <div className="flex flex-col gap-6 pt-7 pb-2 lg:gap-7 lg:p-0">
          <div className="flex flex-col gap-2">
            <span className="hidden text-caption font-bold text-muted-foreground lg:block">
              Krok {step} z 3
            </span>
            <h1 ref={titleRef} tabIndex={-1} className="text-title-1 outline-none">
              {title}
            </h1>
            <p className="font-medium text-muted-foreground">{description}</p>
          </div>
          {onboarding.saveFailed && (
            <Alert tone="error">
              <AlertTitle>{SAVE_FAILED}</AlertTitle>
            </Alert>
          )}
          {step === 1 && <AboutStep form={form} />}
          {step === 2 && <LevelStep form={form} />}
          {step === 3 && <ClubsStep form={form} clubs={clubs} />}
        </div>
        {/* Off the screen edge: iOS 26 Safari turns its bar solid for anything stuck to the edge. */}
        <div className="sticky bottom-5 mt-auto mb-5 pt-4 md:mt-2 lg:static lg:mt-7 lg:mb-0 lg:flex lg:items-center lg:justify-between lg:gap-3 lg:border-t lg:border-border lg:pt-6">
          {step > 1 ? (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="hidden w-auto lg:inline-flex"
              onClick={onboarding.back}
            >
              <ChevronLeft className="size-4.5" aria-hidden />
              Wstecz
            </Button>
          ) : (
            <span className="hidden lg:block" />
          )}
          <Button
            type="submit"
            size="lg"
            className="shadow-float lg:w-auto lg:shadow-none"
            disabled={onboarding.pending}
          >
            {NEXT_LABEL[step]}
          </Button>
        </div>
      </form>
    </OnboardingLayout>
  );
};
