import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";

import { TextLink } from "@/shared/components/text-link";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert";

import { AuthHeader } from "../components/auth-header";
import { AuthFooter, BackToSignIn, OrDivider, SocialSignIn } from "../components/auth-links";
import { AuthResult } from "../components/auth-result";
import { SignUpForm } from "../components/sign-up-form";
import { useSignUp } from "../hooks";

export const SignUpPage = () => {
  const signUp = useSignUp();

  if (signUp.isSuccess) {
    return (
      <div className="flex flex-col gap-7">
        <AuthResult
          illustration="linkSent"
          title={t`Sprawdź skrzynkę`}
          description={
            <>
              <Trans>
                Wysłaliśmy link na{" "}
                <b className="font-bold text-foreground">{signUp.variables.email}</b>. Kliknij go,
                żeby potwierdzić adres i zacząć.
              </Trans>
            </>
          }
        >
          <Alert tone="info">
            <AlertTitle>
              <Trans>Nie widzisz wiadomości?</Trans>
            </AlertTitle>
            <AlertDescription>
              <Trans>Zajrzyj do spamu. Link działa 24 godziny.</Trans>
            </AlertDescription>
          </Alert>
        </AuthResult>
        <BackToSignIn />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-7">
      <AuthHeader title={t`Załóż konto`} />
      <div className="flex flex-col gap-5">
        <SignUpForm signUp={signUp} />
        <OrDivider />
        <div className="grid grid-cols-2 gap-2.5">
          <SocialSignIn short />
        </div>
      </div>
      <AuthFooter>
        <Trans>
          Masz już konto? <TextLink to="/sign-in">Zaloguj się</TextLink>
        </Trans>
      </AuthFooter>
    </div>
  );
};
