import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { Link } from "@tanstack/react-router";

import { buttonVariants } from "@/shared/ui/button";

import { AuthHeader } from "../components/auth-header";
import { BackToSignIn } from "../components/auth-links";
import { AuthResult } from "../components/auth-result";
import { ResetPasswordForm } from "../components/reset-password-form";
import { useResetPassword } from "../hooks";

export const ResetPasswordPage = ({ token }: { token: string }) => {
  const reset = useResetPassword(token);

  if (reset.isSuccess) {
    return (
      <AuthResult
        illustration="confirmed"
        title={t`Hasło zmienione`}
        description={t`Zaloguj się nowym hasłem.`}
      >
        <Link to="/sign-in" className={buttonVariants({ size: "lg" })}>
          <Trans>Zaloguj się</Trans>
        </Link>
      </AuthResult>
    );
  }

  return (
    <div className="flex flex-col gap-7">
      <AuthHeader
        title={t`Ustaw nowe hasło`}
        description={t`Wybierz hasło, którego nie używasz nigdzie indziej.`}
      />
      <ResetPasswordForm reset={reset} />
      <BackToSignIn />
    </div>
  );
};
