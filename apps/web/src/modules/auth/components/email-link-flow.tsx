import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import type { MagicLinkInput } from "@pogramy/validation";
import type { UseMutationResult } from "@tanstack/react-query";
import { useState } from "react";

import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";

import { authErrorMessage } from "../lib/auth-errors";
import { AuthHeader } from "./auth-header";
import { BackToSignIn } from "./auth-links";
import { AuthResult } from "./auth-result";
import { EmailRequestForm } from "./email-request-form";

interface EmailLinkFlowProps {
  title: string;
  description: string;
  sentDescription: string;
  request: UseMutationResult<unknown, Error, MagicLinkInput>;
}

// The answer is the same whether or not the account exists (SR-AUTH-15).
export const EmailLinkFlow = ({
  title,
  description,
  sentDescription,
  request,
}: EmailLinkFlowProps) => {
  const [sentTo, setSentTo] = useState<MagicLinkInput | null>(null);
  const send = (input: MagicLinkInput) =>
    request.mutate(input, { onSuccess: () => setSentTo(input) });

  return (
    <div className="flex flex-col gap-7">
      {sentTo ? (
        <AuthResult
          illustration="linkSent"
          title={t`Sprawdź skrzynkę`}
          description={sentDescription}
        >
          {authErrorMessage(request.error) && (
            <Alert tone="error">
              <AlertTitle>{authErrorMessage(request.error)}</AlertTitle>
            </Alert>
          )}
          <Button
            variant="outline"
            className="w-full"
            disabled={request.isPending}
            onClick={() => send(sentTo)}
          >
            <Trans>Wyślij ponownie</Trans>
          </Button>
        </AuthResult>
      ) : (
        <>
          <AuthHeader title={title} description={description} />
          <EmailRequestForm onSubmit={send} pending={request.isPending} error={request.error} />
        </>
      )}
      <BackToSignIn />
    </div>
  );
};
