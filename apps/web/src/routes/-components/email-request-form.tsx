import { zodResolver } from "@hookform/resolvers/zod";
import { type MagicLinkInput, magicLinkSchema } from "@pogramy/validation";
import type { UseMutationResult } from "@tanstack/react-query";
import { useForm } from "react-hook-form";

import { TextField } from "@/components/text-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authErrorMessage } from "@/features/auth/auth-errors";

interface EmailRequestFormProps {
  request: UseMutationResult<unknown, Error, MagicLinkInput>;
  submitLabel: string;
  sentMessage: string;
}

// The answer is the same whether or not the account exists (SR-AUTH-15).
export const EmailRequestForm = ({ request, submitLabel, sentMessage }: EmailRequestFormProps) => {
  const { register, handleSubmit, formState } = useForm<MagicLinkInput>({
    resolver: zodResolver(magicLinkSchema),
    mode: "onBlur",
  });

  if (request.isSuccess) {
    return (
      <Alert tone="success">
        <AlertTitle>Sprawdź skrzynkę</AlertTitle>
        <AlertDescription>{sentMessage}</AlertDescription>
      </Alert>
    );
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit((input) => request.mutate(input))}
      noValidate
    >
      {request.isError && (
        <Alert tone="error">
          <AlertTitle>{authErrorMessage(request.error)}</AlertTitle>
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
      <Button type="submit" size="lg" disabled={request.isPending}>
        {submitLabel}
      </Button>
    </form>
  );
};
