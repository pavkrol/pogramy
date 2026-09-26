import { createFileRoute } from "@tanstack/react-router";

import { Screen } from "@/components/screen";
import { TextLink } from "@/components/text-link";
import { redirectIfSignedIn } from "@/features/auth/guards";

import { SignUpForm } from "./-components/sign-up-form";

const SignUp = () => (
  <Screen title="Załóż konto">
    <SignUpForm />
    <TextLink to="/sign-in">Masz już konto? Zaloguj się</TextLink>
  </Screen>
);

export const Route = createFileRoute("/sign-up")({
  beforeLoad: ({ context }) => redirectIfSignedIn(context.queryClient),
  component: SignUp,
});
