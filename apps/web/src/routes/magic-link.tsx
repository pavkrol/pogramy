import { createFileRoute } from "@tanstack/react-router";

import { Screen } from "@/components/screen";
import { TextLink } from "@/components/text-link";
import { redirectIfSignedIn } from "@/features/auth/guards";
import { useRequestMagicLink } from "@/features/auth/hooks";

import { EmailRequestForm } from "./-components/email-request-form";

const MagicLink = () => {
  const request = useRequestMagicLink();
  return (
    <Screen title="Zaloguj się linkiem">
      <EmailRequestForm
        request={request}
        submitLabel="Wyślij link"
        sentMessage="Jeśli masz konto w Pogramach, za chwilę dostaniesz link do logowania. Działa 5 minut."
      />
      <TextLink to="/sign-in">Wróć do logowania</TextLink>
    </Screen>
  );
};

export const Route = createFileRoute("/magic-link")({
  beforeLoad: ({ context }) => redirectIfSignedIn(context.queryClient),
  component: MagicLink,
});
