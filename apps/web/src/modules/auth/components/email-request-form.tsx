import { zodResolver } from "@hookform/resolvers/zod";
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { type MagicLinkInput, magicLinkSchema } from "@pogramy/validation";
import { useForm } from "react-hook-form";

import { TextField } from "@/shared/components/text-field";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import { authErrorMessage } from "../lib/auth-errors";

interface EmailRequestFormProps {
  onSubmit: (input: MagicLinkInput) => void;
  pending: boolean;
  error: Error | null;
}

export const EmailRequestForm = ({ onSubmit, pending, error }: EmailRequestFormProps) => {
  const { register, handleSubmit, formState } = useForm<MagicLinkInput>({
    resolver: zodResolver(magicLinkSchema),
    mode: "onBlur",
  });

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      {error && (
        <Alert tone="error">
          <AlertTitle>{authErrorMessage(error)}</AlertTitle>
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
      <Button type="submit" size="lg" disabled={pending}>
        <Trans>Wyślij link</Trans>
      </Button>
    </form>
  );
};
