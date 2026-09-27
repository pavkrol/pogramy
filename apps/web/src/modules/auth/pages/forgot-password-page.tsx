import { EmailLinkFlow } from "../components/email-link-flow";
import { useRequestPasswordReset } from "../hooks";

export const ForgotPasswordPage = () => (
  <EmailLinkFlow
    title="Nie pamiętasz hasła?"
    description="Podaj e-mail konta. Wyślemy link do ustawienia nowego hasła."
    sentDescription="Jeśli masz konto, za chwilę dostaniesz link do ustawienia nowego hasła."
    request={useRequestPasswordReset()}
  />
);
