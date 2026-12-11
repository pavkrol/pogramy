import { zodResolver } from "@hookform/resolvers/zod";
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { REPORT_CATEGORIES, suspendPlayerSchema } from "@pogramy/validation";
import { Controller, useForm, useWatch } from "react-hook-form";

import { useSuspendPlayer } from "@/api/admin/mutations";
import { applyFieldErrors, inlineFailure } from "@/api/errors";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { REPORT_CATEGORY_LABELS, type ReportCategory } from "@/shared/lib/report-categories";
import { showToast } from "@/shared/lib/toasts";
import { Button } from "@/shared/ui/button";
import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Textarea } from "@/shared/ui/textarea";

import { DecisionFields } from "./decision-fields";
import { SheetFooter } from "./sheet-footer";

const SUSPEND_ERRORS = {
  get INVALID_STATE() {
    return t`Tego konta nie można zawiesić: jest już zawieszone albo należy do admina.`;
  },
  get NOT_FOUND() {
    return t`To konto nie istnieje albo zostało usunięte.`;
  },
};

interface SuspendDialogProps {
  player: { id: string; displayName: string; email?: string | null };
  // From a report: its reason is chosen and the report is confirmed with the suspension.
  report?: { id: string; category?: ReportCategory | null };
  onClose: () => void;
}

// ADM-04, D-087
export const SuspendDialog = ({ player, report, onClose }: SuspendDialogProps) => {
  const suspend = useSuspendPlayer();
  const form = useForm({
    resolver: zodResolver(suspendPlayerSchema),
    defaultValues: {
      reason: report?.category ?? undefined,
      details: "",
      reportId: report?.id,
      adminNote: report ? "" : undefined,
      reporterMessage: "",
    },
  });
  const [reason, details, adminNote] = useWatch({
    control: form.control,
    name: ["reason", "details", "adminNote"],
  });
  const canSubmit =
    reason !== undefined &&
    (reason !== "OTHER" || Boolean(details?.trim())) &&
    (!report || Boolean(adminNote?.trim()));
  const { errors } = form.formState;

  const submit = form.handleSubmit((input) =>
    suspend.mutate(
      { id: player.id, input },
      {
        onSuccess: () => {
          showToast({ tone: "success", title: t`Konto zawieszone` });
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
      title={t`Zawiesić konto?`}
      description={[player.displayName, player.email].filter(Boolean).join(" · ")}
    >
      <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
        <Field>
          <FieldLabel id="suspension-reason-label">
            <Trans>Powód</Trans>
          </FieldLabel>
          <Controller
            control={form.control}
            name="reason"
            render={({ field }) => (
              <RadioGroup
                aria-labelledby="suspension-reason-label"
                value={field.value ?? null}
                onValueChange={field.onChange}
              >
                {REPORT_CATEGORIES.map((value) => (
                  <label
                    key={value}
                    className="flex min-h-11 items-center gap-3 text-body font-semibold"
                  >
                    <RadioGroupItem value={value} />
                    {REPORT_CATEGORY_LABELS[value]}
                  </label>
                ))}
              </RadioGroup>
            )}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="suspension-details">
            {reason === "OTHER" ? t`Opis dla gracza` : t`Opis dla gracza (opcjonalnie)`}
          </FieldLabel>
          <Textarea
            id="suspension-details"
            className="min-h-20"
            aria-invalid={Boolean(errors.details)}
            aria-describedby={errors.details ? "suspension-details-error" : undefined}
            {...form.register("details")}
          />
          <FieldError id="suspension-details-error" errors={[errors.details]} />
        </Field>
        <p className="text-body-sm text-muted-foreground">
          <Trans>
            Gracz zostanie wylogowany, a jego zaproszenia odwołane. Dostanie maila z powodem i
            informacją, że może się odwołać, odpowiadając na wiadomość.
          </Trans>
        </p>
        {report && (
          <>
            <span aria-hidden className="h-px bg-border" />
            <DecisionFields
              note={form.register("adminNote")}
              message={form.register("reporterMessage")}
              noteError={errors.adminNote}
              messageError={errors.reporterMessage}
            />
          </>
        )}
        <SheetFooter
          failure={inlineFailure(suspend.error, t`Nie udało się zawiesić konta.`, SUSPEND_ERRORS)}
        >
          <Button
            type="submit"
            variant="destructive"
            size="lg"
            disabled={!canSubmit || suspend.isPending}
          >
            <Trans>Zawieś konto</Trans>
          </Button>
          <Button type="button" variant="ghost" size="lg" onClick={onClose}>
            <Trans>Anuluj</Trans>
          </Button>
        </SheetFooter>
      </form>
    </SheetDialog>
  );
};
