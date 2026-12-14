import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";

import { TextLink } from "@/shared/components/text-link";
import { env } from "@/shared/lib/env";
import { buttonVariants } from "@/shared/ui/button";

import { AuthHeader } from "../components/auth-header";
import { AuthFooter, OrDivider, SocialSignIn } from "../components/auth-links";
import { DemoSignInButton } from "../components/demo-sign-in-button";
import { SignInForm } from "../components/sign-in-form";

export const SignInPage = () => (
  <div className="flex flex-col gap-7">
    <AuthHeader title={t`Zaloguj się`} />
    <div className="flex flex-col gap-5">
      <SignInForm />
      <OrDivider />
      {env.VITE_DEMO_ENABLED && (
        // Phones show it on the welcome screen under the sign-in sheet.
        <div className="hidden flex-col lg:flex">
          <DemoSignInButton />
        </div>
      )}
      <div className="flex flex-col gap-2.5">
        <Link to="/magic-link" className={buttonVariants({ variant: "outline", size: "lg" })}>
          <Mail className="size-4.5" aria-hidden />
          <Trans>Zaloguj się linkiem z e-maila</Trans>
        </Link>
        <SocialSignIn />
      </div>
    </div>
    <AuthFooter>
      <Trans>
        Nie masz konta? <TextLink to="/sign-up">Załóż je</TextLink>
      </Trans>
    </AuthFooter>
  </div>
);
