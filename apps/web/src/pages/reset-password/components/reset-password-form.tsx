import { zodResolver } from "@hookform/resolvers/zod";
import { type ResetPasswordInput, resetPasswordSchema } from "@pogramy/validation";
import { useForm } from "react-hook-form";

import { authErrorMessage } from "@/shared/auth/auth-errors";
import { useResetPassword } from "@/shared/auth/hooks";
import { TextField } from "@/shared/components/text-field";
import { TextLink } from "@/shared/components/text-link";
import { Alert, AlertDescription, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

export const ResetPasswordForm = ({ token }: { token: string }) => {
  const reset = useResetPassword(token);
  const { register, handleSubmit, formState } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    mode: "onBlur",
  });

  if (reset.isSuccess) {
    return (
      <>
        <Alert tone="success">
          <AlertTitle>Hasło zmienione</AlertTitle>
          <AlertDescription>Zaloguj się nowym hasłem.</AlertDescription>
        </Alert>
        <TextLink to="/sign-in">Zaloguj się</TextLink>
      </>
    );
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit((input) => reset.mutate(input))}
      noValidate
    >
      {reset.isError && (
        <Alert tone="error">
          <AlertTitle>{authErrorMessage(reset.error)}</AlertTitle>
        </Alert>
      )}
      <TextField
        id="password"
        label="Nowe hasło (co najmniej 10 znaków)"
        type="password"
        autoComplete="new-password"
        error={formState.errors.password}
        {...register("password")}
      />
      <Button type="submit" size="lg" disabled={reset.isPending}>
        Ustaw hasło
      </Button>
    </form>
  );
};
