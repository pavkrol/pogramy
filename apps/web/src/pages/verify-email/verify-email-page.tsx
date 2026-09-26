import { TokenVerification } from "@/shared/auth/components/token-verification";
import { Screen } from "@/shared/components/screen";

export const VerifyEmailPage = ({ token }: { token: string }) => (
  <Screen title="Potwierdzenie e-maila">
    <TokenVerification
      kind="email"
      token={token}
      successMessage="Adres e-mail jest potwierdzony."
    />
  </Screen>
);
