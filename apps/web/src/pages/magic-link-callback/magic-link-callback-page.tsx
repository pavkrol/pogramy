import { TokenVerification } from "@/shared/auth/components/token-verification";
import { Screen } from "@/shared/components/screen";

export const MagicLinkCallbackPage = ({ token }: { token: string }) => (
  <Screen title="Logowanie">
    <TokenVerification kind="magic-link" token={token} successMessage="Logowanie udane." />
  </Screen>
);
