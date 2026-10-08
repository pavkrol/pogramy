import { zodResolver } from "@hookform/resolvers/zod";
import { completeOnboardingSchema } from "@pogramy/validation";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { ChevronLeft, LogOut } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";

import { AccountMenu } from "@/shared/components/account-menu";
import { ThemeToggle } from "@/shared/components/theme-toggle";
import { Wordmark } from "@/shared/components/wordmark";
import { useIsDesktop } from "@/shared/hooks/use-media-query";
import { GraphQLRequestError } from "@/shared/lib/graphql";
import { meQuery } from "@/shared/session/me";
import { useSignOut } from "@/shared/session/use-sign-out";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import { AboutStep } from "../components/about-step";
import { ClubsStep } from "../components/clubs-step";
import { DoneScreen } from "../components/done-screen";
import { IntroScreen } from "../components/intro-screen";
import { LevelStep } from "../components/level-step";
import { StepList, StepProgress } from "../components/step-progress";
import { clearDraft, loadDraft, saveDraft } from "../draft";
import { clubsQuery, useCompleteOnboarding } from "../hooks";
import {
  isOnboardingField,
  type OnboardingValues,
  type Step,
  STEP_FIELDS,
  stepOfField,
} from "../onboarding-form";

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

const useSignOutToStart = (playerId: string) => {
  const signOut = useSignOut();
  const navigate = useNavigate();
  return () => {
    clearDraft(playerId);
    signOut.mutate(undefined, { onSuccess: () => void navigate({ to: "/" }) });
  };
};

interface ShellProps {
  playerId: string;
  children: ReactNode;
}

const DesktopShell = ({ playerId, step, children }: ShellProps & { step?: Step }) => {
  const onSignOut = useSignOutToStart(playerId);

  return (
    <div className="flex min-h-dvh flex-col px-10 pt-7.5 pb-16 xl:px-22">
      <header className="flex items-center justify-between">
        <Wordmark />
        <div className="-mr-3 flex items-center gap-1">
          <Button variant="ghost" onClick={onSignOut}>
            <LogOut className="size-4.5" aria-hidden />
            Wyloguj się
          </Button>
          <ThemeToggle />
        </div>
      </header>
      {step === undefined ? (
        <div className="flex justify-center pt-8">
          <main className="flex w-130 flex-col rounded-xl bg-card p-10 shadow-float">
            {children}
          </main>
        </div>
      ) : (
        <div className="flex items-start justify-between gap-12 pt-12">
          <aside className="sticky top-12 flex w-95 shrink-0 flex-col gap-8">
            <div className="flex flex-col gap-3">
              <p className="text-display">Uzupełnijmy Twój profil.</p>
              <p className="text-body-lg font-medium text-muted-foreground">
                Trzy krótkie kroki i jesteś w grze. Wszystko zmienisz później w profilu.
              </p>
            </div>
            <StepList step={step} />
          </aside>
          <main className="flex w-150 shrink-0 flex-col gap-7 rounded-xl bg-card p-10 shadow-float">
            {children}
          </main>
        </div>
      )}
    </div>
  );
};

const MobileShell = ({ playerId, header, children }: ShellProps & { header?: ReactNode }) => {
  const onSignOut = useSignOutToStart(playerId);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-140 flex-col px-5 pt-6 md:px-0">
      <header className="flex h-16 items-center gap-5">
        <div className="flex flex-1 items-center gap-3">{header}</div>
        <AccountMenu onSignOut={onSignOut} className="size-11" />
      </header>
      {children}
    </div>
  );
};

export const OnboardingPage = ({ playerId }: { playerId: string }) => {
  const isDesktop = useIsDesktop();
  const navigate = useNavigate();
  const { data: me } = useSuspenseQuery(meQuery(playerId));
  const { data: clubs } = useSuspenseQuery(clubsQuery);
  const complete = useCompleteOnboarding(playerId);
  const [draft] = useState(() => loadDraft(playerId));
  const [started, setStarted] = useState(draft !== undefined);
  const [step, setStep] = useState<Step>(draft?.step ?? 1);
  const [completed, setCompleted] = useState<OnboardingValues>();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const form = useForm<OnboardingValues>({
    resolver: zodResolver(completeOnboardingSchema),
    mode: "onBlur",
    defaultValues: {
      displayName: me.profile.displayName,
      playingSince: "",
      clubIds: [],
      ...draft?.values,
    },
  });

  // A reload in the middle of onboarding comes back to the same step with the same answers.
  useEffect(() => {
    if (started) {
      saveDraft(playerId, { step, values: form.getValues() });
    }
    return form.subscribe({
      formState: { values: true },
      callback: ({ values }) => {
        if (started) {
          saveDraft(playerId, { step, values });
        }
      },
    });
  }, [form, playerId, started, step]);

  // Errors appear when leaving a step; once shown, each one clears as soon as its field is fixed.
  useEffect(
    () =>
      form.subscribe({
        formState: { values: true },
        callback: ({ name }) => {
          if (name !== undefined && isOnboardingField(name) && form.getFieldState(name).error) {
            void form.trigger(name);
          }
        },
      }),
    [form],
  );

  // A new step replaces the whole screen: start it from the top, with focus on its title.
  useEffect(() => {
    window.scrollTo({ top: 0 });
    titleRef.current?.focus({ preventScroll: true });
  }, [step, started]);

  // The message may be off screen, e.g. under the level cards; without it "Dalej" seems to do nothing.
  const showFirstError = () =>
    requestAnimationFrame(() =>
      document
        .querySelector("[data-slot=field-error]")
        ?.scrollIntoView({ block: "center", behavior: "smooth" }),
    );

  const goTo = (next: Step) => {
    complete.reset();
    setStep(next);
  };

  const submit = form.handleSubmit(
    (values) =>
      complete.mutate(values, {
        onSuccess: () => {
          clearDraft(playerId);
          setCompleted(values);
        },
        onError: (error) => {
          if (error instanceof GraphQLRequestError && error.code === "INVALID_STATE") {
            clearDraft(playerId);
            void navigate({ to: "/" });
            return;
          }
          if (error instanceof GraphQLRequestError && error.fields.length > 0) {
            for (const { path, message } of error.fields) {
              if (isOnboardingField(path)) {
                form.setError(path, { message });
              }
            }
            const first = error.fields[0];
            if (first) {
              goTo(stepOfField(first.path));
            }
          }
        },
      }),
    showFirstError,
  );

  const next = async () => {
    if (step === 3) {
      await submit();
      return;
    }
    if (await form.trigger(STEP_FIELDS[step])) {
      goTo(step === 1 ? 2 : 3);
    } else {
      showFirstError();
    }
  };

  const back = () => goTo(step === 3 ? 2 : 1);

  if (completed) {
    const done = <DoneScreen values={completed} clubs={clubs} />;
    return isDesktop ? (
      <DesktopShell playerId={playerId}>{done}</DesktopShell>
    ) : (
      <MobileShell playerId={playerId}>
        <div className="flex flex-1 flex-col pt-6 pb-5 md:pt-0">{done}</div>
      </MobileShell>
    );
  }

  if (!started) {
    const intro = <IntroScreen name={me.profile.displayName} onStart={() => setStarted(true)} />;
    return isDesktop ? (
      <DesktopShell playerId={playerId}>{intro}</DesktopShell>
    ) : (
      <MobileShell playerId={playerId}>
        <div className="flex flex-1 flex-col pt-6 pb-5 md:pt-0">{intro}</div>
      </MobileShell>
    );
  }

  const { title, description } = TITLES[step];
  const showSaveError =
    complete.isError &&
    !(complete.error instanceof GraphQLRequestError && complete.error.fields.length > 0);
  const content = (
    <>
      <div className="flex flex-col gap-2">
        {isDesktop && (
          <span className="text-caption font-bold text-muted-foreground">Krok {step} z 3</span>
        )}
        <h1 ref={titleRef} tabIndex={-1} className="text-title-1 outline-none">
          {title}
        </h1>
        <p className="font-medium text-muted-foreground">{description}</p>
      </div>
      {showSaveError && (
        <Alert tone="error">
          <AlertTitle>{SAVE_FAILED}</AlertTitle>
        </Alert>
      )}
      {step === 1 && <AboutStep form={form} />}
      {step === 2 && <LevelStep form={form} />}
      {step === 3 && <ClubsStep form={form} clubs={clubs} />}
    </>
  );
  const nextButton = (
    <Button
      type="submit"
      size="lg"
      className={isDesktop ? "w-auto" : "shadow-float"}
      disabled={complete.isPending}
    >
      {NEXT_LABEL[step]}
    </Button>
  );

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void next();
  };

  return isDesktop ? (
    <DesktopShell playerId={playerId} step={step}>
      <form className="contents" onSubmit={onSubmit} noValidate>
        {content}
        <div className="flex items-center justify-between gap-3 border-t border-border pt-6">
          {step > 1 ? (
            <Button type="button" variant="outline" size="lg" className="w-auto" onClick={back}>
              <ChevronLeft className="size-4.5" aria-hidden />
              Wstecz
            </Button>
          ) : (
            <span />
          )}
          {nextButton}
        </div>
      </form>
    </DesktopShell>
  ) : (
    <MobileShell
      playerId={playerId}
      header={
        <>
          {step > 1 && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Wstecz"
              className="-ml-2.5"
              onClick={back}
            >
              <ChevronLeft className="size-6" aria-hidden />
            </Button>
          )}
          <StepProgress step={step} />
        </>
      }
    >
      <form className="contents" onSubmit={onSubmit} noValidate>
        <div className="flex flex-col gap-6 pt-7 pb-2">{content}</div>
        {/* Off the screen edge: iOS 26 Safari turns its bar solid for anything stuck to the edge. */}
        <div className="sticky bottom-5 mt-auto mb-5 pt-4 md:mt-2">{nextButton}</div>
      </form>
    </MobileShell>
  );
};
