import { zodResolver } from "@hookform/resolvers/zod";
import { REPORT_CATEGORIES, reportPlayerSchema } from "@pogramy/validation";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { applyFieldErrors, FAILURE, inlineFailure } from "@/api/errors";
import { useBlockPlayer, useReportPlayer } from "@/api/safety/mutations";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { showToast } from "@/shared/lib/toasts";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/shared/ui/field";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";
import { Textarea } from "@/shared/ui/textarea";

const CATEGORY_LABELS: Record<(typeof REPORT_CATEGORIES)[number], string> = {
  HARASSMENT: "Nękanie lub obraźliwe wiadomości",
  SPAM: "Spam lub oszustwo",
  FAKE_ACCOUNT: "Fałszywe konto",
  OTHER: "Inne",
};

const REPORT_ERRORS = {
  NOT_FOUND: "Ten profil jest już niedostępny.",
  RATE_LIMITED: "W ciągu doby można wysłać najwyżej 10 zgłoszeń. Spróbuj później.",
};

interface ReportSheetProps {
  player: { id: string; displayName: string };
  // From a conversation the report carries a copy of it (D-048).
  isFromConversation: boolean;
  onClose: () => void;
}

// SEC-02, D-086: a reason is chosen by the player; „Inne” needs a description.
export const ReportSheet = ({ player, isFromConversation, onClose }: ReportSheetProps) => {
  const report = useReportPlayer();
  const block = useBlockPlayer();
  const [shouldBlock, setShouldBlock] = useState(false);
  const form = useForm({
    resolver: zodResolver(reportPlayerSchema),
    defaultValues: { playerId: player.id, fromConversation: isFromConversation, body: "" },
  });
  const category = useWatch({ control: form.control, name: "category" });
  const body = useWatch({ control: form.control, name: "body" }) ?? "";
  const canSend = category !== undefined && (category !== "OTHER" || body.trim() !== "");
  const failure =
    inlineFailure(report.error, FAILURE.report, REPORT_ERRORS) ??
    inlineFailure(block.error, FAILURE.block);
  const bodyError = form.formState.errors.body;

  const finish = (title: string) => {
    showToast({ tone: "success", title });
    onClose();
  };

  const blockAfterReport = () =>
    block.mutate(player.id, { onSuccess: () => finish("Zgłoszenie wysłane, gracz zablokowany") });

  // A report already sent is not sent again when only the block failed.
  const submit = form.handleSubmit((values) => {
    if (report.isSuccess) {
      blockAfterReport();
      return;
    }
    report.mutate(values, {
      onSuccess: () => (shouldBlock ? blockAfterReport() : finish("Zgłoszenie wysłane")),
      onError: (error) => applyFieldErrors(form, error),
    });
  });

  return (
    <SheetDialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      title="Zgłoś gracza"
      description={player.displayName}
    >
      <form className="flex flex-col gap-5" onSubmit={submit} noValidate>
        <Field>
          <FieldLabel id="report-category-label">Powód</FieldLabel>
          <Controller
            control={form.control}
            name="category"
            render={({ field }) => (
              <RadioGroup
                aria-labelledby="report-category-label"
                value={field.value ?? null}
                onValueChange={field.onChange}
              >
                {REPORT_CATEGORIES.map((value) => (
                  <label
                    key={value}
                    className="flex min-h-11 items-center gap-3 text-body font-semibold"
                  >
                    <RadioGroupItem value={value} />
                    {CATEGORY_LABELS[value]}
                  </label>
                ))}
              </RadioGroup>
            )}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="report-body">
            {category === "OTHER" ? "Opis" : "Opis (opcjonalnie)"}
          </FieldLabel>
          <Textarea
            id="report-body"
            aria-invalid={Boolean(bodyError)}
            aria-describedby={bodyError ? "report-body-error" : undefined}
            {...form.register("body")}
          />
          <FieldError id="report-body-error" errors={[bodyError]} />
        </Field>
        {isFromConversation && (
          <p className="text-body-sm text-muted-foreground">
            Do zgłoszenia dołączymy kopię tej rozmowy.
          </p>
        )}
        <label className="flex min-h-11 items-center gap-3 text-body font-semibold">
          <Checkbox
            checked={shouldBlock}
            onCheckedChange={(isChecked) => setShouldBlock(isChecked)}
          />
          Zablokuj też tego gracza
        </label>
        <div className="sticky -bottom-8 -mx-5 -mb-8 flex flex-col gap-1 border-t border-border bg-background px-5 pt-3 pb-8 lg:bottom-0 lg:-mx-7 lg:mb-0 lg:px-7 lg:pb-0">
          {failure && (
            <Alert tone="error" className="mb-2">
              <AlertTitle>{failure}</AlertTitle>
            </Alert>
          )}
          <Button
            type="submit"
            size="lg"
            disabled={!canSend || report.isPending || block.isPending}
          >
            Wyślij zgłoszenie
          </Button>
          <Button type="button" variant="ghost" size="lg" onClick={onClose}>
            Anuluj
          </Button>
        </div>
      </form>
    </SheetDialog>
  );
};
