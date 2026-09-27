import { EmailLinkFlow } from "../components/email-link-flow";
import { useRequestMagicLink } from "../hooks";

export const MagicLinkPage = () => (
  <EmailLinkFlow
    title="Zaloguj się linkiem"
    description="Wyślemy Ci link. Klikasz i jesteś zalogowany, bez hasła."
    sentDescription="Jeśli masz konto, za chwilę dostaniesz link do logowania. Działa 5 minut."
    request={useRequestMagicLink()}
  />
);
