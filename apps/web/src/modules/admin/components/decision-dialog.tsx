import { zodResolver } from "@hookform/resolvers/zod";
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { reportDecisionSchema } from "@pogramy/validation";
import { useForm, useWatch } from "react-hook-form";

import { useDecideReport } from "@/api/admin/mutations";
import { applyFieldErrors, inlineFailure } from "@/api/errors";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { showToast } from "@/shared/lib/toasts";
import { Button } from "@/shared/ui/button";

import { DecisionFields } from "./decision-fields";
import { SheetFooter } from "./sheet-footer";

const DECISION = {
  confirm: {
    get title() {
      return t`Potwierdzić zgłoszenie?`;
    },
    get submit() {
      return t`Potwierdź`;
    },
    get toast() {
      return t`Zgłoszenie potwierdzone`;
    },
  },
  reject: {
    get title() {
      return t`Odrzucić zgłoszenie?`;
    },
    get submit() {
      return t`Odrzuć`;
    },
    get toast() {
      return t`Zgłoszenie odrzucone`;
    },
  },
};

// D-092: confirming a no-show dispute voids the rating.
const DISPUTE_DECISION = {
  confirm: {
    get title() {
      return t`Unieważnić ocenę?`;
    },
    get submit() {
      return t`Unieważnij ocenę`;
    },
    get toast() {
      return t`Ocena unieważniona`;
    },
  },
  reject: {
    get title() {
      return t`Odrzucić spór?`;
    },
    get submit() {
      return t`Odrzuć`;
    },
    get toast() {
      return t`Spór odrzucony`;
    },
  },
};

const DECISION_ERRORS = {
  get INVALID_STATE() {
    return t`To zgłoszenie jest już rozpatrzone.`;
  },
};

interface DecisionDialogProps {
  reportId: string;
  decision: "confirm" | "reject";
  // "Kuba · Nękanie lub obraźliwe wiadomości"
  summary: string;
  isDispute?: boolean;
  onClose: () => void;
}

// ADM-03, D-087: neither decision changes the reported player's account.
export const DecisionDialog = ({
  reportId,
  decision,
  summary,
  isDispute = false,
  onClose,
}: DecisionDialogProps) => {
  const decide = useDecideReport();
  const form = useForm({
    resolver: zodResolver(reportDecisionSchema),
    defaultValues: { adminNote: "", reporterMessage: "" },
  });
  const note = useWatch({ control: form.control, name: "adminNote" });
  const copy = (isDispute ? DISPUTE_DECISION : DECISION)[decision];
  const { errors } = form.formState;

  const submit = form.handleSubmit((input) =>
    decide.mutate(
      { id: reportId, decision, input },
      {
        onSuccess: () => {
          showToast({ tone: "success", title: copy.toast });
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
      title={copy.title}
      description={summary}
    >
      <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
        <DecisionFields
          note={form.register("adminNote")}
          message={form.register("reporterMessage")}
          noteError={errors.adminNote}
          messageError={errors.reporterMessage}
        />
        <SheetFooter
          failure={inlineFailure(decide.error, t`Nie udało się zapisać decyzji.`, DECISION_ERRORS)}
        >
          <Button type="submit" size="lg" disabled={!note.trim() || decide.isPending}>
            {copy.submit}
          </Button>
          <Button type="button" variant="ghost" size="lg" onClick={onClose}>
            <Trans>Anuluj</Trans>
          </Button>
        </SheetFooter>
      </form>
    </SheetDialog>
  );
};
