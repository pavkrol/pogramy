import { zodResolver } from "@hookform/resolvers/zod";
import { type SignInInput, signInSchema } from "@pogramy/validation";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";

import { PasswordField } from "@/shared/components/password-field";
import { TextField } from "@/shared/components/text-field";
import { TextLink } from "@/shared/components/text-link";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import { authErrorMessage } from "../auth-errors";
import { useSignIn } from "../hooks";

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
      {signIn.isError && (
        <Alert tone="error">
          <AlertTitle>{authErrorMessage(signIn.error)}</AlertTitle>
        </Alert>
      )}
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
        autoComplete="current-password"
        labelAside={
          <TextLink to="/forgot-password" className="text-caption font-bold">
            Nie pamiętasz hasła?
          </TextLink>
        }
        error={formState.errors.password}
        {...register("password")}
      />
      <Button type="submit" size="lg" disabled={signIn.isPending}>
        Zaloguj się
      </Button>
    </form>
  );
};
