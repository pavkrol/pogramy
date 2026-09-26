import { Screen } from "@/shared/components/screen";
import { TextLink } from "@/shared/components/text-link";

import { SignInForm } from "../components/sign-in-form";

export const SignInPage = () => (
  <Screen title="Zaloguj się">
    <SignInForm />
    <nav className="flex flex-col items-start gap-3">
      <TextLink to="/magic-link">Zaloguj się linkiem z e-maila</TextLink>
      <TextLink to="/forgot-password">Nie pamiętasz hasła?</TextLink>
      <TextLink to="/sign-up">Nie masz konta? Załóż je</TextLink>
    </nav>
  </Screen>
);
