import { Trans, useLingui } from "@lingui/react/macro";
import { Link } from "@tanstack/react-router";

import { Image } from "@/shared/components/image";
import { LanguageToggle } from "@/shared/components/language-toggle";
import { ThemeToggle } from "@/shared/components/theme-toggle";
import { Wordmark } from "@/shared/components/wordmark";
import { env } from "@/shared/lib/env";
import { buttonVariants } from "@/shared/ui/button";

import { HEADLINE, type Invite, PITCH } from "../constants";
import { DemoSignInButton } from "./demo-sign-in-button";
import { DevelopmentBanner } from "./development-banner";

// Phone layout; on desktop the same content is the left column of AuthLayout.
export const WelcomeScreen = ({ invite }: { invite?: Invite }) => {
  const { i18n } = useLingui();
  return (
    <div className="flex h-dvh min-h-150 flex-col overflow-hidden px-5 pt-14 pb-8">
      {env.VITE_DEMO_ENABLED && <DevelopmentBanner className="-mx-5 -mt-14 mb-6" />}
      <header className="-mt-2.5 flex items-center justify-between">
        <Wordmark />
        <div className="-mr-3 flex items-center">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>
      <main className="flex min-h-0 flex-1 flex-col">
        <div className="flex flex-col gap-3 pt-7.5">
          <h1 className="text-title-1">{invite?.headline ?? i18n._(HEADLINE)}</h1>
          <p className="text-muted-foreground">{i18n._(PITCH)}</p>
        </div>
        {invite && <div className="pt-6">{invite.card}</div>}
        <div className="mt-8 flex min-h-0 flex-1 items-center justify-center">
          <Image name="welcome" className="max-h-full w-full object-contain" />
        </div>
        <div className="flex flex-col gap-2.5 pt-6">
          <Link to="/sign-up" className={buttonVariants({ size: "lg" })}>
            <Trans>Załóż konto</Trans>
          </Link>
          <Link to="/sign-in" className={buttonVariants({ variant: "outline", size: "lg" })}>
            <Trans>Mam już konto</Trans>
          </Link>
          {env.VITE_DEMO_ENABLED && <DemoSignInButton />}
        </div>
      </main>
    </div>
  );
};
