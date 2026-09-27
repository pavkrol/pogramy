import { MailCheck } from "lucide-react";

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
          icon={MailCheck}
          tone="info"
          title="Sprawdź skrzynkę"
          description={
            <>
              Wysłaliśmy link na{" "}
              <b className="font-bold text-foreground">{signUp.variables.email}</b>. Kliknij go,
              żeby potwierdzić adres i zacząć.
            </>
          }
        >
          <Alert tone="info">
            <AlertTitle>Nie widzisz wiadomości?</AlertTitle>
            <AlertDescription>Zajrzyj do spamu. Link działa 24 godziny.</AlertDescription>
          </Alert>
        </AuthResult>
        <BackToSignIn />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-7">
      <AuthHeader title="Załóż konto" />
      <div className="flex flex-col gap-5">
        <SignUpForm signUp={signUp} />
        <OrDivider />
        <div className="grid grid-cols-2 gap-2.5">
          <SocialSignIn short />
        </div>
      </div>
      <AuthFooter>
        Masz już konto? <TextLink to="/sign-in">Zaloguj się</TextLink>
      </AuthFooter>
    </div>
  );
};
