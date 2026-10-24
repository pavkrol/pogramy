import { zodResolver } from "@hookform/resolvers/zod";
import { type SignUpInput, signUpSchema } from "@pogramy/validation";
import type { UseMutationResult } from "@tanstack/react-query";
import { useForm } from "react-hook-form";

import { PasswordField } from "@/shared/components/password-field";
import { TextField } from "@/shared/components/text-field";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import { authErrorMessage } from "../lib/auth-errors";

export const SignUpForm = ({
  signUp,
}: {
  signUp: UseMutationResult<unknown, Error, SignUpInput>;
}) => {
  const { register, handleSubmit, formState } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    mode: "onBlur",
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit((input) => signUp.mutate(input))}
      noValidate
    >
      {authErrorMessage(signUp.error) && (
        <Alert tone="error">
          <AlertTitle>{authErrorMessage(signUp.error)}</AlertTitle>
        </Alert>
      )}
      <TextField
        id="displayName"
        label="Imię lub pseudonim"
        autoComplete="nickname"
        description="Tak zobaczą Cię inni gracze."
        error={formState.errors.displayName}
        {...register("displayName")}
      />
      <TextField
        id="email"
        label="E-mail"
        type="email"
        autoComplete="email"
        placeholder="ty@example.com"
        error={formState.errors.email}
        {...register("email")}
      />
      <PasswordField
        id="password"
        label="Hasło"
        autoComplete="new-password"
        placeholder="Co najmniej 10 znaków"
        error={formState.errors.password}
        {...register("password")}
      />
      <p className="text-caption text-muted-foreground">
        Zakładając konto, akceptujesz regulamin i politykę prywatności.
      </p>
      <Button type="submit" size="lg" disabled={signUp.isPending}>
        Załóż konto
      </Button>
    </form>
  );
};
