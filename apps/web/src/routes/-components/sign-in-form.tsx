import { zodResolver } from "@hookform/resolvers/zod";
import { type SignInInput, signInSchema } from "@pogramy/validation";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";

import { TextField } from "@/components/text-field";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authErrorMessage } from "@/features/auth/auth-errors";
import { useSignIn } from "@/features/auth/hooks";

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
        error={formState.errors.email}
        {...register("email")}
      />
      <TextField
        id="password"
        label="Hasło"
        type="password"
        autoComplete="current-password"
        error={formState.errors.password}
        {...register("password")}
      />
      <Button type="submit" size="lg" disabled={signIn.isPending}>
        Zaloguj się
      </Button>
    </form>
  );
};
