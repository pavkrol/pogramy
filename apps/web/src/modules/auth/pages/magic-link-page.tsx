import { t } from "@lingui/core/macro";

import { EmailLinkFlow } from "../components/email-link-flow";
import { useRequestMagicLink } from "../hooks";

export const MagicLinkPage = () => (
  <EmailLinkFlow
    title={t`Zaloguj się linkiem`}
    description={t`Wyślemy Ci link. Klikasz i jesteś zalogowany, bez hasła.`}
    sentDescription={t`Jeśli masz konto, za chwilę dostaniesz link do logowania. Działa 5 minut.`}
    request={useRequestMagicLink()}
  />
);
