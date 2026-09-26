import { zodResolver } from "@hookform/resolvers/zod";
import { type SignUpInput, signUpSchema } from "@pogramy/validation";
import { useForm } from "react-hook-form";

import { TextField } from "@/components/text-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authErrorMessage } from "@/features/auth/auth-errors";
import { useSignUp } from "@/features/auth/hooks";

export const SignUpForm = () => {
  const signUp = useSignUp();
  const { register, handleSubmit, formState, getValues } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    mode: "onBlur",
  });

  if (signUp.isSuccess) {
    return (
      <Alert tone="success">
        <AlertTitle>Sprawdź skrzynkę</AlertTitle>
        <AlertDescription>
          Wysłaliśmy link na {getValues("email")}. Kliknij go, żeby potwierdzić adres.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit((input) => signUp.mutate(input))}
      noValidate
    >
      {signUp.isError && (
        <Alert tone="error">
          <AlertTitle>{authErrorMessage(signUp.error)}</AlertTitle>
        </Alert>
      )}
      <TextField
        id="displayName"
        label="Imię lub pseudonim"
        autoComplete="nickname"
        error={formState.errors.displayName}
        {...register("displayName")}
      />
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
        label="Hasło (co najmniej 10 znaków)"
        type="password"
        autoComplete="new-password"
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
