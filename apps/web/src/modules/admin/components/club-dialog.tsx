import { zodResolver } from "@hookform/resolvers/zod";
import { clubSchema } from "@pogramy/validation";
import { useForm } from "react-hook-form";

import { useSaveClub } from "@/api/admin/mutations";
import type { AdminClub } from "@/api/admin/queries";
import { applyFieldErrors, inlineFailure } from "@/api/errors";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { TextField } from "@/shared/components/text-field";
import { showToast } from "@/shared/lib/toasts";
import { Button } from "@/shared/ui/button";

import { SheetFooter } from "./sheet-footer";

const CLUB_ERRORS = { DUPLICATE_CLUB: "W tym mieście jest już klub o tej nazwie." };

interface ClubDialogProps {
  // Without a club: a new one.
  club?: AdminClub;
  onClose: () => void;
}

// ADM-01, D-018
export const ClubDialog = ({ club, onClose }: ClubDialogProps) => {
  const save = useSaveClub();
  const form = useForm({
    resolver: zodResolver(clubSchema),
    defaultValues: { name: club?.name ?? "", city: club?.city ?? "", address: club?.address ?? "" },
  });
  const { errors } = form.formState;

  const submit = form.handleSubmit((input) =>
    save.mutate(
      { id: club?.id, input },
      {
        onSuccess: () => {
          showToast({ tone: "success", title: club ? "Klub zapisany" : "Klub dodany" });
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
      title={club ? "Edytuj klub" : "Dodaj klub"}
    >
      <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
        <TextField id="club-name" label="Nazwa" error={errors.name} {...form.register("name")} />
        <TextField id="club-city" label="Miasto" error={errors.city} {...form.register("city")} />
        <TextField
          id="club-address"
          label="Adres"
          error={errors.address}
          {...form.register("address")}
        />
        <SheetFooter
          failure={inlineFailure(save.error, "Nie udało się zapisać klubu.", CLUB_ERRORS)}
        >
          <Button type="submit" size="lg" disabled={save.isPending}>
            Zapisz
          </Button>
          <Button type="button" variant="ghost" size="lg" onClick={onClose}>
            Anuluj
          </Button>
        </SheetFooter>
      </form>
    </SheetDialog>
  );
};
