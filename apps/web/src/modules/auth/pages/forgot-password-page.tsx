import { t } from "@lingui/core/macro";

import { EmailLinkFlow } from "../components/email-link-flow";
import { useRequestPasswordReset } from "../hooks";

export const ForgotPasswordPage = () => (
  <EmailLinkFlow
    title={t`Nie pamiętasz hasła?`}
    description={t`Podaj e-mail konta. Wyślemy link do ustawienia nowego hasła.`}
    sentDescription={t`Jeśli masz konto, za chwilę dostaniesz link do ustawienia nowego hasła.`}
    request={useRequestPasswordReset()}
  />
);
