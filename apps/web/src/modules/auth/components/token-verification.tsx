import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { Link, Navigate } from "@tanstack/react-router";
import { CircleX, LoaderCircle } from "lucide-react";

import { buttonVariants } from "@/shared/ui/button";

import { useVerifyToken } from "../hooks";
import { invalidTokenMessage } from "../lib/auth-errors";
import { AuthHeader } from "./auth-header";
import { BackToSignIn } from "./auth-links";
import { AuthResult } from "./auth-result";

interface TokenVerificationProps {
  kind: "email" | "magic-link";
  token: string;
}

const Invalid = ({ kind }: Pick<TokenVerificationProps, "kind">) => (
  <div className="flex flex-col gap-7">
    {kind === "magic-link" ? (
      <AuthResult
        icon={CircleX}
        tone="error"
        title={t`Link wygasł`}
        description={invalidTokenMessage()}
      >
        <Link to="/magic-link" className={buttonVariants({ size: "lg" })}>
          <Trans>Wyślij nowy link</Trans>
        </Link>
      </AuthResult>
    ) : (
      // Signing in with an unverified address sends a new verification link.
      <AuthResult
        icon={CircleX}
        tone="error"
        title={t`Link wygasł`}
        description={t`Link jest nieprawidłowy albo wygasł. Zaloguj się, a wyślemy nowy.`}
      >
        <Link to="/sign-in" className={buttonVariants({ size: "lg" })}>
          <Trans>Zaloguj się</Trans>
        </Link>
      </AuthResult>
    )}
    {kind === "magic-link" && <BackToSignIn />}
  </div>
);

export const TokenVerification = ({ kind, token }: TokenVerificationProps) => {
  const verification = useVerifyToken(kind, token);

  if (!token || verification.isError) {
    return <Invalid kind={kind} />;
  }

  if (verification.isPending) {
    return (
      <div className="flex flex-col gap-7">
        <AuthHeader
          title={kind === "email" ? t`Potwierdzenie e-maila` : t`Logowanie`}
          description={t`Chwilę, sprawdzamy link z e-maila.`}
        />
        <div
          role="status"
          className="flex items-center gap-3 rounded-lg bg-card p-4 text-button font-semibold shadow-card"
        >
          <LoaderCircle className="size-5.5 animate-spin text-muted-foreground" aria-hidden />
          <Trans>Sprawdzamy link…</Trans>
        </div>
      </div>
    );
  }

  if (kind === "magic-link") {
    return <Navigate to="/" replace />;
  }

  return (
    <AuthResult
      illustration="confirmed"
      title={t`E-mail potwierdzony`}
      description={t`Konto jest gotowe. Zacznij od ustawienia, kiedy możesz grać.`}
    >
      <Link to="/" className={buttonVariants({ size: "lg" })}>
        <Trans>Przejdź do aplikacji</Trans>
      </Link>
    </AuthResult>
  );
};
