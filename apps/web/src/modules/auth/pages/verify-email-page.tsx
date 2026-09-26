import { Screen } from "@/shared/components/screen";

import { TokenVerification } from "../components/token-verification";

export const VerifyEmailPage = ({ token }: { token: string }) => (
  <Screen title="Potwierdzenie e-maila">
    <TokenVerification
      kind="email"
      token={token}
      successMessage="Adres e-mail jest potwierdzony."
    />
  </Screen>
);
