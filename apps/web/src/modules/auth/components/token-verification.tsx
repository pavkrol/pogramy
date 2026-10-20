import { Link, Navigate } from "@tanstack/react-router";
import { CircleCheck, CircleX, LoaderCircle } from "lucide-react";

import { buttonVariants } from "@/shared/ui/button";

import { useVerifyToken } from "../hooks";
import { INVALID_TOKEN_MESSAGE } from "../lib/auth-errors";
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
        title="Link wygasł"
        description={INVALID_TOKEN_MESSAGE}
      >
        <Link to="/magic-link" className={buttonVariants({ size: "lg" })}>
          Wyślij nowy link
        </Link>
      </AuthResult>
    ) : (
      // Signing in with an unverified address sends a new verification link.
      <AuthResult
        icon={CircleX}
        tone="error"
        title="Link wygasł"
        description="Link jest nieprawidłowy albo wygasł. Zaloguj się, a wyślemy nowy."
      >
        <Link to="/sign-in" className={buttonVariants({ size: "lg" })}>
          Zaloguj się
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
          title={kind === "email" ? "Potwierdzenie e-maila" : "Logowanie"}
          description="Chwilę, sprawdzamy link z e-maila."
        />
        <div
          role="status"
          className="flex items-center gap-3 rounded-lg bg-card p-4 text-button font-semibold shadow-card"
        >
          <LoaderCircle className="size-5.5 animate-spin text-muted-foreground" aria-hidden />
          Sprawdzamy link…
        </div>
      </div>
    );
  }

  if (kind === "magic-link") {
    return <Navigate to="/" replace />;
  }

  return (
    <AuthResult
      icon={CircleCheck}
      tone="success"
      title="E-mail potwierdzony"
      description="Konto jest gotowe. Zacznij od ustawienia, kiedy możesz grać."
    >
      <Link to="/" className={buttonVariants({ size: "lg" })}>
        Przejdź do aplikacji
      </Link>
    </AuthResult>
  );
};
