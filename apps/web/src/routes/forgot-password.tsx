import { createFileRoute } from "@tanstack/react-router";

import { Screen } from "@/components/screen";
import { TextLink } from "@/components/text-link";
import { useRequestPasswordReset } from "@/features/auth/hooks";

import { EmailRequestForm } from "./-components/email-request-form";

const ForgotPassword = () => {
  const request = useRequestPasswordReset();
  return (
    <Screen title="Nowe hasło">
      <EmailRequestForm
        request={request}
        submitLabel="Wyślij link"
        sentMessage="Jeśli masz konto w Pogramach, za chwilę dostaniesz link do ustawienia nowego hasła."
      />
      <TextLink to="/sign-in">Wróć do logowania</TextLink>
    </Screen>
  );
};

export const Route = createFileRoute("/forgot-password")({ component: ForgotPassword });
