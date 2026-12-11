import { zodResolver } from "@hookform/resolvers/zod";
import { t } from "@lingui/core/macro";
import { sendMessageSchema } from "@pogramy/validation";
import { Send } from "lucide-react";
import { useForm } from "react-hook-form";

import { applyFieldErrors, FAILURE, inlineFailure } from "@/api/errors";
import { useSendMessage } from "@/api/messages/mutations";
import { useIsDesktop } from "@/shared/hooks/use-media-query";
import { Button } from "@/shared/ui/button";
import { FieldError } from "@/shared/ui/field";
import { Textarea } from "@/shared/ui/textarea";

const bodySchema = sendMessageSchema.pick({ body: true });

const SEND_ERRORS = {
  get RATE_LIMITED() {
    return t`Za dużo wiadomości naraz. Spróbuj za chwilę.`;
  },
  get WAITING_FOR_REPLY() {
    return t`Limit wysłanych wiadomości przekroczony. Zaczekaj na odpowiedź.`;
  },
  get NOT_FOUND() {
    return t`Nie możesz już pisać w tej rozmowie.`;
  },
  get BLOCKED() {
    return t`Nie możesz już pisać w tej rozmowie.`;
  },
};

interface ComposerProps {
  playerId: string;
  // D-081: three messages wait for the first reply.
  waitingNote?: string;
}

export const Composer = ({ playerId, waitingNote }: ComposerProps) => {
  const send = useSendMessage(playerId);
  const isDesktop = useIsDesktop();
  const form = useForm({ resolver: zodResolver(bodySchema), defaultValues: { body: "" } });
  const failure = inlineFailure(send.error, FAILURE.sendMessage, SEND_ERRORS);
  const bodyError = form.formState.errors.body;
  const isDisabled = waitingNote !== undefined;

  // The field empties at once, so text typed while sending stays; a failed message comes back.
  const submit = form.handleSubmit(({ body }) => {
    if (send.isPending) {
      return;
    }
    form.setValue("body", "");
    send.mutate(body, {
      onError: (error) => {
        if (!form.getValues("body")) {
          form.setValue("body", body);
        }
        applyFieldErrors(form, error);
      },
    });
  });

  return (
    <form className="flex flex-col gap-2" onSubmit={submit} noValidate>
      {waitingNote && (
        <p className="px-2 text-center text-caption text-muted-foreground">{waitingNote}</p>
      )}
      {(failure ?? bodyError) && (
        <FieldError
          id="message-error"
          className="px-2"
          errors={[bodyError ?? { message: failure }]}
        />
      )}
      <div className="flex items-end gap-2.5">
        <Textarea
          aria-label={t`Wiadomość`}
          aria-invalid={Boolean(bodyError)}
          aria-describedby={bodyError || failure ? "message-error" : undefined}
          rows={1}
          disabled={isDisabled}
          className="field-sizing-content max-h-36 min-h-control-lg rounded-xl px-4.5 py-3.5 shadow-card disabled:opacity-100"
          onKeyDown={(event) => {
            // Enter sends on desktop; phones keep Enter for a new line.
            if (isDesktop && event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              if (form.getValues("body").trim()) {
                void submit();
              }
            }
          }}
          {...form.register("body")}
        />
        <Button
          type="submit"
          size="icon"
          aria-label={t`Wyślij`}
          disabled={isDisabled || send.isPending}
          className="size-control-lg shrink-0 shadow-card disabled:bg-secondary disabled:text-muted-foreground disabled:opacity-100"
        >
          <Send className="size-5.5" aria-hidden />
        </Button>
      </div>
    </form>
  );
};
