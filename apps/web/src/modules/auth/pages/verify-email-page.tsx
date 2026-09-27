import { TokenVerification } from "../components/token-verification";

export const VerifyEmailPage = ({ token }: { token: string }) => (
  <TokenVerification kind="email" token={token} />
);
