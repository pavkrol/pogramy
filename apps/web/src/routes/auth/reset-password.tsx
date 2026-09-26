import { zodResolver } from "@hookform/resolvers/zod";
import { type ResetPasswordInput, resetPasswordSchema } from "@pogramy/validation";
import { createFileRoute } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Screen } from "@/components/screen";
import { TextField } from "@/components/text-field";
import { TextLink } from "@/components/text-link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authErrorMessage } from "@/features/auth/auth-errors";
import { useResetPassword } from "@/features/auth/hooks";

const ResetPassword = () => {
  const { token } = Route.useSearch();
  const reset = useResetPassword(token);
  const { register, handleSubmit, formState } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    mode: "onBlur",
  });

  return (
    <Screen title="Nowe hasło">
      {reset.isSuccess ? (
        <>
          <Alert tone="success">
            <AlertTitle>Hasło zmienione</AlertTitle>
            <AlertDescription>Zaloguj się nowym hasłem.</AlertDescription>
          </Alert>
          <TextLink to="/sign-in">Zaloguj się</TextLink>
        </>
      ) : (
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
      )}
    </Screen>
  );
};

export const Route = createFileRoute("/auth/reset-password")({
  validateSearch: z.object({ token: z.string().catch("") }),
  component: ResetPassword,
});
