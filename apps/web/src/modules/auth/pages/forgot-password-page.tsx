import { Screen } from "@/shared/components/screen";
import { TextLink } from "@/shared/components/text-link";

import { EmailRequestForm } from "../components/email-request-form";
import { useRequestPasswordReset } from "../hooks";

export const ForgotPasswordPage = () => {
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
