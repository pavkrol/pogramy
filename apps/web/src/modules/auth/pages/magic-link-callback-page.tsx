import { TokenVerification } from "../components/token-verification";

export const MagicLinkCallbackPage = ({ token }: { token: string }) => (
  <TokenVerification kind="magic-link" token={token} />
);
