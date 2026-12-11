import { zodResolver } from "@hookform/resolvers/zod";
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { type SignInInput, signInSchema } from "@pogramy/validation";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";

import { PasswordField } from "@/shared/components/password-field";
import { TextField } from "@/shared/components/text-field";
import { TextLink } from "@/shared/components/text-link";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import { useSignIn } from "../hooks";
import { authErrorMessage } from "../lib/auth-errors";

export const SignInForm = () => {
  const signIn = useSignIn();
  const navigate = useNavigate();
  const { register, handleSubmit, formState } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    mode: "onBlur",
  });

  const onSubmit = handleSubmit((input) =>
    signIn.mutate(input, { onSuccess: () => void navigate({ to: "/" }) }),
  );

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      {authErrorMessage(signIn.error) && (
        <Alert tone="error">
          <AlertTitle>{authErrorMessage(signIn.error)}</AlertTitle>
        </Alert>
      )}
      <TextField
        id="email"
        label={t`E-mail`}
        type="email"
        autoComplete="email"
        placeholder="ty@example.com"
        error={formState.errors.email}
        {...register("email")}
      />
      <div className="flex flex-col gap-2">
        <PasswordField
          id="password"
          label={t`Hasło`}
          autoComplete="current-password"
          error={formState.errors.password}
          {...register("password")}
        />
        <TextLink to="/forgot-password" className="self-end text-caption font-bold">
          <Trans>Nie pamiętasz hasła?</Trans>
        </TextLink>
      </div>
      <Button type="submit" size="lg" disabled={signIn.isPending}>
        <Trans>Zaloguj się</Trans>
      </Button>
    </form>
  );
};
