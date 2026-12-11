import { zodResolver } from "@hookform/resolvers/zod";
import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import {
  ONE_OFF_MAX_DAYS_AHEAD,
  type SaveOneOffWindowInput,
  saveOneOffWindowSchema,
  type SaveRecurringWindowsInput,
  saveRecurringWindowsSchema,
  warsawDate,
} from "@pogramy/validation";
import { type ReactNode, useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { useSaveOneOffWindow, useSaveRecurringWindows } from "@/api/availability/mutations";
import { applyFieldErrors, FAILURE, inlineFailure } from "@/api/errors";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { TimeSelect } from "@/shared/components/time-select";
import { shortWeekdays, toIsoDate, toLocalDate } from "@/shared/lib/dates";
import { intlLocale } from "@/shared/lib/locale";
import { cn } from "@/shared/lib/utils";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Calendar } from "@/shared/ui/calendar";
import { FieldError } from "@/shared/ui/field";
import { Tabs } from "@/shared/ui/tabs";

import { type OneOffWindowItem, type RecurringGroup } from "../lib/windows";

export type WindowTarget =
  | { kind: "new" }
  | { kind: "recurring"; group: RecurringGroup }
  | { kind: "one-off"; oneOff: OneOffWindowItem };

const gone = () => t`Tego terminu już nie ma. Odśwież stronę.`;

const TimeFields = ({ start, end }: { start: ReactNode; end: ReactNode }) => (
  <div className="grid grid-cols-2 gap-2.5">
    {start}
    {end}
  </div>
);

const SaveButton = ({ isPending, isEditing }: { isPending: boolean; isEditing: boolean }) => (
  <Button type="submit" size="lg" disabled={isPending}>
    {isEditing ? t`Zapisz zmiany` : t`Zapisz termin`}
  </Button>
);

interface FormProps {
  playerId: string;
  onDone: () => void;
}

const WeeklyForm = ({ group, playerId, onDone }: FormProps & { group?: RecurringGroup }) => {
  const saveRecurring = useSaveRecurringWindows(playerId);
  const [failure, setFailure] = useState<string>();
  const form = useForm<SaveRecurringWindowsInput>({
    resolver: zodResolver(saveRecurringWindowsSchema),
    defaultValues: {
      weekdays: group?.weekdays ?? [],
      start: group?.start,
      end: group?.end,
      replaceWindowIds: group?.ids,
    },
  });
  const onError = (error: unknown) => {
    if (!applyFieldErrors(form, error)) {
      setFailure(inlineFailure(error, FAILURE.save, { NOT_FOUND: gone() }));
    }
  };

  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={form.handleSubmit((values) => {
        setFailure(undefined);
        saveRecurring.mutate(values, { onSuccess: onDone, onError });
      })}
    >
      <Controller
        control={form.control}
        name="weekdays"
        render={({ field, fieldState }) => (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-body-sm font-bold">
              <Trans>W które dni?</Trans>
            </legend>
            <div className="flex gap-1.5">
              {shortWeekdays().map((label, index) => {
                const weekday = index + 1;
                const on = field.value.includes(weekday);
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={on}
                    className={cn(
                      "h-11 min-w-0 flex-1 rounded-full text-body-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      on
                        ? "border-2 border-secondary-foreground bg-secondary text-secondary-foreground"
                        : "border border-input bg-card",
                    )}
                    onClick={() =>
                      field.onChange(
                        on
                          ? field.value.filter((day) => day !== weekday)
                          : [...field.value, weekday].sort((a, b) => a - b),
                      )
                    }
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <FieldError errors={[fieldState.error]} />
          </fieldset>
        )}
      />
      <TimeFields
        start={
          <Controller
            control={form.control}
            name="start"
            render={({ field, fieldState }) => <TimeSelect {...field} error={fieldState.error} />}
          />
        }
        end={
          <Controller
            control={form.control}
            name="end"
            render={({ field, fieldState }) => <TimeSelect {...field} error={fieldState.error} />}
          />
        }
      />
      {failure && (
        <Alert tone="error">
          <AlertTitle>{failure}</AlertTitle>
        </Alert>
      )}
      <SaveButton isPending={saveRecurring.isPending} isEditing={Boolean(group)} />
    </form>
  );
};

const longDate = () =>
  new Intl.DateTimeFormat(intlLocale(), {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

const OnceForm = ({ oneOff, playerId, onDone }: FormProps & { oneOff?: OneOffWindowItem }) => {
  const saveOneOff = useSaveOneOffWindow(playerId);
  const [failure, setFailure] = useState<string>();
  const today = warsawDate();
  const form = useForm<SaveOneOffWindowInput>({
    resolver: zodResolver(saveOneOffWindowSchema),
    defaultValues: {
      date: oneOff?.date ?? today,
      start: oneOff?.start,
      end: oneOff?.end,
      replaceWindowId: oneOff?.id,
    },
  });
  const onError = (error: unknown) => {
    if (!applyFieldErrors(form, error)) {
      setFailure(inlineFailure(error, FAILURE.save, { NOT_FOUND: gone() }));
    }
  };
  const first = toLocalDate(today);
  const last = new Date(first);
  last.setDate(first.getDate() + ONE_OFF_MAX_DAYS_AHEAD);

  return (
    <form
      className="flex flex-col gap-5"
      noValidate
      onSubmit={form.handleSubmit((values) => {
        setFailure(undefined);
        saveOneOff.mutate(values, { onSuccess: onDone, onError });
      })}
    >
      <Controller
        control={form.control}
        name="date"
        render={({ field, fieldState }) => (
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-body-sm font-bold">
              <Trans>Kiedy?</Trans>
            </legend>
            <div className="rounded-lg bg-card p-3 shadow-card">
              <Calendar
                mode="single"
                required
                selected={toLocalDate(field.value)}
                defaultMonth={toLocalDate(field.value)}
                startMonth={first}
                endMonth={last}
                disabled={{ before: first, after: last }}
                onSelect={(date) => field.onChange(toIsoDate(date))}
              />
            </div>
            <p aria-live="polite" className="text-body-sm font-semibold">
              {longDate().format(toLocalDate(field.value))}
            </p>
            <FieldError errors={[fieldState.error]} />
          </fieldset>
        )}
      />
      <TimeFields
        start={
          <Controller
            control={form.control}
            name="start"
            render={({ field, fieldState }) => <TimeSelect {...field} error={fieldState.error} />}
          />
        }
        end={
          <Controller
            control={form.control}
            name="end"
            render={({ field, fieldState }) => <TimeSelect {...field} error={fieldState.error} />}
          />
        }
      />
      {failure && (
        <Alert tone="error">
          <AlertTitle>{failure}</AlertTitle>
        </Alert>
      )}
      <SaveButton isPending={saveOneOff.isPending} isEditing={Boolean(oneOff)} />
    </form>
  );
};

type Kind = "weekly" | "once";

const kindOptions = () =>
  [
    ["weekly", t`Co tydzień`],
    ["once", t`Jednorazowo`],
  ] as const;

const DESCRIPTIONS: Record<WindowTarget["kind"], string | undefined> = {
  new: undefined,
  get recurring() {
    return t`Co tydzień`;
  },
  get "one-off"() {
    return t`Jednorazowo`;
  },
};

interface WindowDialogProps {
  target: WindowTarget | null;
  playerId: string;
  onClose: () => void;
}

export const WindowDialog = ({ target, playerId, onClose }: WindowDialogProps) => {
  const [kind, setKind] = useState<Kind>("weekly");
  const isEditing = target !== null && target.kind !== "new";
  // Every new window starts on "Co tydzień", whatever was picked last time.
  const close = () => {
    setKind("weekly");
    onClose();
  };
  const description = target ? DESCRIPTIONS[target.kind] : undefined;

  return (
    <SheetDialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
      title={isEditing ? t`Zmień termin` : t`Dodaj termin`}
      description={description}
    >
      <div className="flex flex-col gap-5">
        {target?.kind === "new" && (
          <Tabs
            label={t`Rodzaj terminu`}
            options={kindOptions()}
            value={kind}
            onValueChange={setKind}
          />
        )}
        {target?.kind === "recurring" && (
          <WeeklyForm group={target.group} playerId={playerId} onDone={close} />
        )}
        {target?.kind === "one-off" && (
          <OnceForm oneOff={target.oneOff} playerId={playerId} onDone={close} />
        )}
        {target?.kind === "new" &&
          (kind === "weekly" ? (
            <WeeklyForm playerId={playerId} onDone={close} />
          ) : (
            <OnceForm playerId={playerId} onDone={close} />
          ))}
      </div>
    </SheetDialog>
  );
};
