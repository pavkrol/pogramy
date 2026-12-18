import { zodResolver } from "@hookform/resolvers/zod";
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { type SignUpInput, signUpSchema } from "@pogramy/validation";
import type { UseMutationResult } from "@tanstack/react-query";
import { useForm } from "react-hook-form";

import { PasswordField } from "@/shared/components/password-field";
import { TextField } from "@/shared/components/text-field";
import { TextLink } from "@/shared/components/text-link";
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
        label={t`Imię lub pseudonim`}
        autoComplete="nickname"
        description={t`Tak zobaczą Cię inni gracze.`}
        error={formState.errors.displayName}
        {...register("displayName")}
      />
      <TextField
        id="email"
        label={t`E-mail`}
        type="email"
        autoComplete="email"
        placeholder="ty@example.com"
        error={formState.errors.email}
        {...register("email")}
      />
      <PasswordField
        id="password"
        label={t`Hasło`}
        autoComplete="new-password"
        placeholder={t`Co najmniej 10 znaków`}
        error={formState.errors.password}
        {...register("password")}
      />
      <p className="text-caption text-muted-foreground">
        <Trans>
          Zakładając konto, akceptujesz{" "}
          <TextLink to="/privacy" className="text-caption">
            politykę prywatności
          </TextLink>
          .
        </Trans>
      </p>
      <Button type="submit" size="lg" disabled={signUp.isPending}>
        <Trans>Załóż konto</Trans>
      </Button>
    </form>
  );
};
