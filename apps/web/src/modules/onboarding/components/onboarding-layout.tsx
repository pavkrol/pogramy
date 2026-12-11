import { Trans } from "@lingui/react/macro";
import { LogOut } from "lucide-react";
import type { ReactNode } from "react";

import { PinnedAccountMenu } from "@/shared/components/account-menu";
import { Image, type ImageName } from "@/shared/components/image";
import { ThemeToggle } from "@/shared/components/theme-toggle";
import { Wordmark } from "@/shared/components/wordmark";
import { cn } from "@/shared/lib/utils";
import { useSignOutToStart } from "@/shared/session/use-sign-out";
import { Button } from "@/shared/ui/button";

import { clearDraft } from "../lib/draft";
import type { Step } from "../lib/onboarding-form";
import { StepList } from "./step-progress";

const STEP_ILLUSTRATIONS: Record<Step, ImageName> = {
  1: "aboutYou",
  2: "level",
  3: "clubs",
};

interface OnboardingLayoutProps {
  playerId: string;
  // With a step: the steps beside a wide card on desktop. Without: one narrow card, centred.
  step?: Step;
  mobileHeader?: ReactNode;
  children: ReactNode;
}

export const OnboardingLayout = ({
  playerId,
  step,
  mobileHeader,
  children,
}: OnboardingLayoutProps) => {
  const onSignOut = useSignOutToStart(() => clearDraft(playerId));

  return (
    <div className="flex min-h-dvh flex-col lg:px-10 lg:pt-7.5 lg:pb-16 xl:px-22">
      <PinnedAccountMenu onSignOut={onSignOut} className="pt-8.5 lg:hidden" />
      <header className="hidden items-center justify-between lg:flex">
        <Wordmark />
        <div className="-mr-3 flex items-center gap-1">
          <Button variant="ghost" onClick={onSignOut}>
            <LogOut className="size-4.5" aria-hidden />
            <Trans>Wyloguj się</Trans>
          </Button>
          <ThemeToggle />
        </div>
      </header>
      <div
        className={cn(
          "mx-auto flex w-full max-w-140 flex-1 flex-col px-5 pt-6 md:px-0 lg:max-w-none lg:flex-none lg:flex-row lg:items-start",
          step === undefined
            ? "lg:justify-center lg:pt-8"
            : "lg:justify-between lg:gap-12 lg:pt-12",
        )}
      >
        {step !== undefined && (
          // Agreed exception to "no arbitrary values": the step illustration centres in the screen height.
          <aside className="sticky top-12 hidden h-[calc(100dvh-6rem)] w-95 shrink-0 flex-col gap-8 lg:flex">
            <div className="flex flex-col gap-3">
              <p className="text-display">
                <Trans>Uzupełnijmy Twój profil.</Trans>
              </p>
              <p className="text-body-lg font-medium text-muted-foreground">
                <Trans>
                  Trzy krótkie kroki i jesteś w grze. Wszystko zmienisz później w profilu.
                </Trans>
              </p>
            </div>
            <StepList step={step} />
            <div className="flex min-h-0 flex-1 items-center justify-center">
              <Image name={STEP_ILLUSTRATIONS[step]} className="max-h-full w-72" />
            </div>
          </aside>
        )}
        <main
          className={cn(
            "flex flex-1 flex-col lg:flex-none lg:rounded-xl lg:bg-card lg:p-10 lg:shadow-float",
            step === undefined ? "lg:w-130" : "lg:w-150",
          )}
        >
          <header className="flex h-16 items-center gap-3 pr-16 lg:hidden">{mobileHeader}</header>
          {children}
        </main>
      </div>
    </div>
  );
};
