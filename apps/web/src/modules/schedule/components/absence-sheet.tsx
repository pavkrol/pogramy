import { zodResolver } from "@hookform/resolvers/zod";
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { disputeNoShowSchema, MAX_NO_SHOW_DISPUTES } from "@pogramy/validation";
import { useForm, useWatch } from "react-hook-form";

import { applyFieldErrors, FAILURE, inlineFailure } from "@/api/errors";
import { useCloseAbsence, useDisputeNoShow } from "@/api/ratings/mutations";
import type { Absence } from "@/api/ratings/queries";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { toWarsawTime } from "@/shared/lib/dates";
import { showToast } from "@/shared/lib/toasts";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { Textarea } from "@/shared/ui/textarea";

import { GamePlayer } from "./rating-form";

const limitMessage = () => {
  const limit = MAX_NO_SHOW_DISPUTES;
  return t`W ciągu 30 dni można wysłać najwyżej ${limit} sporów o nieobecność.`;
};

const nextDispute = (day: string) => t`Kolejne zgłoszenie wyślesz od ${day}.`;

const DISPUTE_ERRORS = {
  get INVALID_STATE() {
    return t`Tego zgłoszenia nie można już wysłać.`;
  },
  get RATE_LIMITED() {
    return limitMessage();
  },
  get FORBIDDEN() {
    return t`Wysłanie zgłoszenia dotyczącego nieobecności jest obecnie niemożliwe.`;
  },
};

// "11.11", in Warsaw time.
const dayAndMonth = (instant: string) => {
  const [, month, day] = toWarsawTime(instant).date.split("-");
  return `${Number(day)}.${month}`;
};

const Notice = ({ children }: { children: string }) => (
  <p className="text-body-sm text-muted-foreground">{children}</p>
);

interface AbsenceSheetProps {
  absence: Absence;
  onClose: () => void;
}

// GAME-13, D-032, D-092: the player learns only about the no-show; „Zamknij” takes it off Start.
export const AbsenceSheet = ({ absence, onClose }: AbsenceSheetProps) => {
  const dispute = useDisputeNoShow();
  const close = useCloseAbsence();
  const form = useForm({
    resolver: zodResolver(disputeNoShowSchema),
    defaultValues: { attendanceCheckId: absence.id, body: "", includeConversation: false },
  });
  const body = useWatch({ control: form.control, name: "body" });
  const includeConversation = useWatch({ control: form.control, name: "includeConversation" });
  const bodyError = form.formState.errors.body;
  const failure = inlineFailure(dispute.error ?? close.error, FAILURE.dispute, DISPUTE_ERRORS);
  const isAvailable = absence.dispute === "AVAILABLE";

  const submit = form.handleSubmit((input) =>
    dispute.mutate(
      {
        id: input.attendanceCheckId,
        body: input.body,
        includeConversation: input.includeConversation,
      },
      {
        onSuccess: () => {
          showToast({ tone: "success", title: t`Zgłoszenie wysłane` });
          onClose();
        },
        onError: (error) => applyFieldErrors(form, error),
      },
    ),
  );
  const closeAbsence = () => close.mutate(absence.id, { onSuccess: onClose });

  return (
    <SheetDialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      title={t`Nieobecność na meczu`}
    >
      <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
        <GamePlayer invitation={absence.invitation} player={absence.invitation.inviter} />
        <p className="text-body">
          <Trans>
            Według oceny zapraszającego nie było Cię na tym meczu. Ta nieobecność obniża frekwencję
            na Twoim profilu.
          </Trans>
        </p>
        {absence.dispute === "LIMIT_REACHED" && (
          <Notice>
            {absence.nextDisputeAt
              ? `${limitMessage()} ${nextDispute(dayAndMonth(absence.nextDisputeAt))}`
              : limitMessage()}
          </Notice>
        )}
        {absence.dispute === "BLOCKED" && (
          <Notice>{t`Wysłanie zgłoszenia dotyczącego nieobecności jest obecnie niemożliwe.`}</Notice>
        )}
        {isAvailable && (
          <>
            <p className="mt-1 text-body font-bold">
              <Trans>Jeśli nie zgadzasz się, możesz wysłać zgłoszenie:</Trans>
            </p>
            <Field>
              <FieldLabel htmlFor="absence-body">
                <Trans>Opis</Trans>
              </FieldLabel>
              <Textarea
                id="absence-body"
                aria-invalid={Boolean(bodyError)}
                aria-describedby={bodyError ? "absence-body-error" : undefined}
                {...form.register("body")}
              />
              <FieldError id="absence-body-error" errors={[bodyError]} />
            </Field>
            <label className="flex min-h-11 items-center gap-3 text-body font-semibold">
              <Checkbox
                checked={includeConversation}
                onCheckedChange={(isChecked) => form.setValue("includeConversation", isChecked)}
              />
              <Trans>Dołącz kopię Waszej rozmowy</Trans>
            </label>
            <Notice>{t`Zgłoszenie możesz wysłać do ${dayAndMonth(absence.disputeUntil)}.`}</Notice>
          </>
        )}
        <div className="sticky -bottom-8 -mx-5 -mb-8 flex flex-col gap-1 border-t border-border bg-background px-5 pt-3 pb-8 lg:bottom-0 lg:-mx-7 lg:mb-0 lg:px-7 lg:pb-0">
          {failure && (
            <Alert tone="error" className="mb-2">
              <AlertTitle>{failure}</AlertTitle>
            </Alert>
          )}
          {isAvailable && (
            <Button type="submit" size="lg" disabled={!body.trim() || dispute.isPending}>
              <Trans>Wyślij zgłoszenie</Trans>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="lg"
            disabled={close.isPending}
            onClick={closeAbsence}
          >
            <Trans>Zamknij</Trans>
          </Button>
        </div>
      </form>
    </SheetDialog>
  );
};
