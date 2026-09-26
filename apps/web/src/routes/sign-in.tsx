import { createFileRoute } from "@tanstack/react-router";

import { Screen } from "@/components/screen";
import { TextLink } from "@/components/text-link";
import { redirectIfSignedIn } from "@/features/auth/guards";

import { SignInForm } from "./-components/sign-in-form";

const SignIn = () => (
  <Screen title="Zaloguj się">
    <SignInForm />
    <nav className="flex flex-col items-start gap-3">
      <TextLink to="/magic-link">Zaloguj się linkiem z e-maila</TextLink>
      <TextLink to="/forgot-password">Nie pamiętasz hasła?</TextLink>
      <TextLink to="/sign-up">Nie masz konta? Załóż je</TextLink>
    </nav>
  </Screen>
);

export const Route = createFileRoute("/sign-in")({
  beforeLoad: ({ context }) => redirectIfSignedIn(context.queryClient),
  component: SignIn,
});
