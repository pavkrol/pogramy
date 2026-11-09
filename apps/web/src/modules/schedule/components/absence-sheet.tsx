import { zodResolver } from "@hookform/resolvers/zod";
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

const DISPUTE_ERRORS = {
  INVALID_STATE: "Tego zgłoszenia nie można już wysłać.",
  RATE_LIMITED: `W ciągu 30 dni można wysłać najwyżej ${MAX_NO_SHOW_DISPUTES} sporów o nieobecność.`,
  FORBIDDEN: "Wysłanie zgłoszenia dotyczącego nieobecności jest obecnie niemożliwe.",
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
          showToast({ tone: "success", title: "Zgłoszenie wysłane" });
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
      title="Nieobecność na meczu"
    >
      <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
        <GamePlayer invitation={absence.invitation} player={absence.invitation.inviter} />
        <p className="text-body">
          Według oceny zapraszającego nie było Cię na tym meczu. Ta nieobecność obniża frekwencję na
          Twoim profilu.
        </p>
        {absence.dispute === "LIMIT_REACHED" && (
          <Notice>
            {`W ciągu 30 dni można wysłać najwyżej ${MAX_NO_SHOW_DISPUTES} sporów o nieobecność.${
              absence.nextDisputeAt
                ? ` Kolejne zgłoszenie wyślesz od ${dayAndMonth(absence.nextDisputeAt)}.`
                : ""
            }`}
          </Notice>
        )}
        {absence.dispute === "BLOCKED" && (
          <Notice>Wysłanie zgłoszenia dotyczącego nieobecności jest obecnie niemożliwe.</Notice>
        )}
        {isAvailable && (
          <>
            <p className="mt-1 text-body font-bold">
              Jeśli nie zgadzasz się, możesz wysłać zgłoszenie:
            </p>
            <Field>
              <FieldLabel htmlFor="absence-body">Opis</FieldLabel>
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
              Dołącz kopię Waszej rozmowy
            </label>
            <Notice>{`Zgłoszenie możesz wysłać do ${dayAndMonth(absence.disputeUntil)}.`}</Notice>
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
              Wyślij zgłoszenie
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="lg"
            disabled={close.isPending}
            onClick={closeAbsence}
          >
            Zamknij
          </Button>
        </div>
      </form>
    </SheetDialog>
  );
};
