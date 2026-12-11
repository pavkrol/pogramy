import { zodResolver } from "@hookform/resolvers/zod";
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { cancelInvitationSchema } from "@pogramy/validation";
import { useForm } from "react-hook-form";

import { applyFieldErrors, FAILURE, inlineFailure } from "@/api/errors";
import { useCancelInvitation } from "@/api/invitations/mutations";
import type { Invitation } from "@/api/invitations/queries";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { formatShortDay, toWarsawTime } from "@/shared/lib/dates";
import { formatRange } from "@/shared/lib/time";
import { showToast } from "@/shared/lib/toasts";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { Textarea } from "@/shared/ui/textarea";

const messageSchema = cancelInvitationSchema.pick({ message: true });

const CANCEL_ERRORS = {
  get INVALID_STATE() {
    return t`To zaproszenie jest już nieaktualne.`;
  },
  get NOT_FOUND() {
    return t`To zaproszenie jest już nieaktualne.`;
  },
  get SLOT_IN_PAST() {
    return t`Ten termin już się zaczął.`;
  },
};

interface CancelSheetProps {
  invitation: Invitation;
  viewerId: string;
  onClose: () => void;
}

// GAME-06, D-079: the inviter withdraws an invitation, either party cancels a game.
export const CancelSheet = ({ invitation, viewerId, onClose }: CancelSheetProps) => {
  const cancel = useCancelInvitation();
  const form = useForm({ resolver: zodResolver(messageSchema), defaultValues: { message: "" } });
  const isGame = invitation.status === "ACCEPTED";
  const other = invitation.inviter.id === viewerId ? invitation.invitee : invitation.inviter;
  const start = toWarsawTime(invitation.slotStart);
  const end = toWarsawTime(invitation.slotEnd);
  const failure = inlineFailure(cancel.error, FAILURE.cancelInvitation, CANCEL_ERRORS);
  const messageError = form.formState.errors.message;

  const submit = form.handleSubmit(({ message }) =>
    cancel.mutate(
      { id: invitation.id, message: message ?? undefined },
      {
        onSuccess: () => {
          showToast({ tone: "success", title: isGame ? t`Gra odwołana` : t`Zaproszenie odwołane` });
          onClose();
        },
        onError: (error) => applyFieldErrors(form, error),
      },
    ),
  );

  return (
    <SheetDialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      title={isGame ? t`Odwołać grę?` : t`Odwołać zaproszenie?`}
    >
      <form className="flex flex-col gap-5" onSubmit={submit} noValidate>
        <p className="text-body-sm text-muted-foreground tabular-nums">
          {other.displayName} · {formatShortDay(start.date)},{" "}
          {formatRange(start.minute, end.minute)} · {invitation.club.name}
        </p>
        <Field>
          <FieldLabel htmlFor="cancellation-message">
            <Trans>Wiadomość (opcjonalnie)</Trans>
          </FieldLabel>
          <Textarea
            id="cancellation-message"
            aria-invalid={Boolean(messageError)}
            aria-describedby={messageError ? "cancellation-message-error" : undefined}
            {...form.register("message")}
          />
          <FieldError id="cancellation-message-error" errors={[messageError]} />
        </Field>
        <div className="sticky -bottom-8 -mx-5 -mb-8 flex flex-col gap-1 border-t border-border bg-background px-5 pt-3 pb-8 lg:bottom-0 lg:-mx-7 lg:mb-0 lg:px-7 lg:pb-0">
          {failure && (
            <Alert tone="error" className="mb-2">
              <AlertTitle>{failure}</AlertTitle>
            </Alert>
          )}
          <Button type="submit" variant="destructive" size="lg" disabled={cancel.isPending}>
            {isGame ? t`Odwołaj grę` : t`Odwołaj zaproszenie`}
          </Button>
          <Button type="button" variant="ghost" size="lg" onClick={onClose}>
            <Trans>Nie odwołuj</Trans>
          </Button>
        </div>
      </form>
    </SheetDialog>
  );
};
