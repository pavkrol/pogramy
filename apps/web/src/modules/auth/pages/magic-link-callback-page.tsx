import { Screen } from "@/shared/components/screen";

import { TokenVerification } from "../components/token-verification";

export const MagicLinkCallbackPage = ({ token }: { token: string }) => (
  <Screen title="Logowanie">
    <TokenVerification kind="magic-link" token={token} successMessage="Logowanie udane." />
  </Screen>
);
