import { EmailRequestForm } from "@/shared/auth/components/email-request-form";
import { useRequestMagicLink } from "@/shared/auth/hooks";
import { Screen } from "@/shared/components/screen";
import { TextLink } from "@/shared/components/text-link";

export const MagicLinkPage = () => {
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
