import { zodResolver } from "@hookform/resolvers/zod";
import { type ResetPasswordInput, resetPasswordSchema } from "@pogramy/validation";
import type { UseMutationResult } from "@tanstack/react-query";
import { useForm } from "react-hook-form";

import { PasswordField } from "@/shared/components/password-field";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import { authErrorMessage } from "../lib/auth-errors";

export const ResetPasswordForm = ({
  reset,
}: {
  reset: UseMutationResult<unknown, Error, ResetPasswordInput>;
}) => {
  const { register, handleSubmit, formState } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    mode: "onBlur",
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit((input) => reset.mutate(input))}
      noValidate
    >
      {authErrorMessage(reset.error) && (
        <Alert tone="error">
          <AlertTitle>{authErrorMessage(reset.error)}</AlertTitle>
        </Alert>
      )}
      <PasswordField
        id="password"
        label="Nowe hasło"
        autoComplete="new-password"
        placeholder="Co najmniej 10 znaków"
        description="Co najmniej 10 znaków. Najlepiej kilka słów."
        error={formState.errors.password}
        {...register("password")}
      />
      <Button type="submit" size="lg" disabled={reset.isPending}>
        Ustaw hasło
      </Button>
    </form>
  );
};
