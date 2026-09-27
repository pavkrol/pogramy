import { Link } from "@tanstack/react-router";
import { CircleCheck } from "lucide-react";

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
        icon={CircleCheck}
        tone="success"
        title="Hasło zmienione"
        description="Zaloguj się nowym hasłem."
      >
        <Link to="/sign-in" className={buttonVariants({ size: "lg" })}>
          Zaloguj się
        </Link>
      </AuthResult>
    );
  }

  return (
    <div className="flex flex-col gap-7">
      <AuthHeader
        title="Ustaw nowe hasło"
        description="Wybierz hasło, którego nie używasz nigdzie indziej."
      />
      <ResetPasswordForm reset={reset} />
      <BackToSignIn />
    </div>
  );
};
