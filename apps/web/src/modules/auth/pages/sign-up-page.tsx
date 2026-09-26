import { Screen } from "@/shared/components/screen";
import { TextLink } from "@/shared/components/text-link";

import { SignUpForm } from "../components/sign-up-form";

export const SignUpPage = () => (
  <Screen title="Załóż konto">
    <SignUpForm />
    <TextLink to="/sign-in">Masz już konto? Zaloguj się</TextLink>
  </Screen>
);
