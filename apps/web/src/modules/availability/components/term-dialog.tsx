import { zodResolver } from "@hookform/resolvers/zod";
import {
  ONE_OFF_MAX_DAYS_AHEAD,
  type SaveOneOffWindowInput,
  saveOneOffWindowSchema,
  type SaveRecurringWindowsInput,
  saveRecurringWindowsSchema,
  warsawDate,
} from "@pogramy/validation";
import { ChevronDown } from "lucide-react";
import { type ComponentProps, type ReactNode, useState } from "react";
import {
  Controller,
  type FieldError as FormError,
  type FieldPath,
  type FieldValues,
  useForm,
  type UseFormReturn,
} from "react-hook-form";

import { useSaveOneOffWindow, useSaveRecurringWindows } from "@/api/availability/mutations";
import { GraphQLRequestError } from "@/api/client";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { formatTime, TIME_OPTIONS } from "@/shared/lib/time";
import { cn } from "@/shared/lib/utils";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Calendar } from "@/shared/ui/calendar";
import { FieldDescription, FieldError } from "@/shared/ui/field";

import { type OneOffTerm, type RecurringGroup, SHORT_WEEKDAYS } from "../terms";

export type TermTarget =
  | { kind: "new" }
  | { kind: "recurring"; group: RecurringGroup }
  | { kind: "one-off"; term: OneOffTerm };

const SAVE_FAILED = "Nie udało się zapisać. Sprawdź połączenie i spróbuj ponownie.";
const GONE = "Tego terminu już nie ma. Odśwież stronę.";

const DEFAULT_START = 18 * 60;
const DEFAULT_END = 21 * 60;

const failureMessage = (error: unknown) =>
  error instanceof GraphQLRequestError && error.code === "NOT_FOUND" ? GONE : SAVE_FAILED;

const applyFieldErrors = <T extends FieldValues>(form: UseFormReturn<T>, error: unknown) => {
  if (!(error instanceof GraphQLRequestError)) {
    return false;
  }
  const isField = (path: string): path is FieldPath<T> => path in form.getValues();
  for (const { path, message } of error.fields) {
    if (isField(path)) {
      form.setError(path, { message });
    }
  }
  return error.fields.length > 0;
};

const Select = ({ className, children, ...props }: ComponentProps<"select">) => (
  <div className={cn("relative", className)}>
    <select
      className="h-control-lg w-full appearance-none rounded-md border border-input bg-card pr-11 pl-4 text-body text-foreground tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-error"
      {...props}
    >
      {children}
    </select>
    <ChevronDown
      aria-hidden
      className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted-foreground"
    />
  </div>
);

interface TimeSelectProps {
  name: "start" | "end";
  value: number;
  onChange: (minutes: number) => void;
  onBlur: () => void;
  error?: FormError;
}

const TimeSelect = ({ name, value, onChange, onBlur, error }: TimeSelectProps) => (
  <label className="flex min-w-0 flex-col gap-1.5">
    <span className="text-body-sm font-bold">{name === "start" ? "Od" : "Do"}</span>
    <Select
      value={String(value)}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${name}-error` : undefined}
      onChange={(event) => onChange(Number(event.target.value))}
      onBlur={onBlur}
    >
      {TIME_OPTIONS.map((minutes) => (
        <option key={minutes} value={minutes}>
          {formatTime(minutes)}
        </option>
      ))}
    </Select>
    <FieldError id={`${name}-error`} errors={[error]} />
  </label>
);

const TimeFields = ({ start, end }: { start: ReactNode; end: ReactNode }) => (
  <div className="flex flex-col gap-1.5">
    <div className="grid grid-cols-2 gap-2.5">
      {start}
      {end}
    </div>
    <FieldDescription>
      Co najmniej godzina. Terminy, które się nakładają, połączymy w jeden.
    </FieldDescription>
  </div>
);

const SaveButton = ({ pending, editing }: { pending: boolean; editing: boolean }) => (
  <Button type="submit" size="lg" disabled={pending}>
    {editing ? "Zapisz zmiany" : "Zapisz termin"}
  </Button>
);

const EditNote = () => (
  <p className="rounded-md bg-selected px-3.5 py-3 text-caption font-semibold text-muted-foreground">
    Zmiana nie wpływa na zaproszenia, które już masz.
  </p>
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
      start: group?.start ?? DEFAULT_START,
      end: group?.end ?? DEFAULT_END,
      replaceWindowIds: group?.ids,
    },
  });
  const onError = (error: unknown) => {
    if (!applyFieldErrors(form, error)) {
      setFailure(failureMessage(error));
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
            <legend className="mb-2 text-body-sm font-bold">W które dni?</legend>
            <div className="flex gap-1.5">
              {SHORT_WEEKDAYS.map((label, index) => {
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
      {group && <EditNote />}
      {failure && (
        <Alert tone="error">
          <AlertTitle>{failure}</AlertTitle>
        </Alert>
      )}
      <SaveButton pending={saveRecurring.isPending} editing={Boolean(group)} />
    </form>
  );
};

// The calendar works with local dates; the form and the API with "YYYY-MM-DD".
const toLocalDate = (date: string) => {
  const [year = 1970, month = 1, day = 1] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const longDate = new Intl.DateTimeFormat("pl-PL", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

const OnceForm = ({ term, playerId, onDone }: FormProps & { term?: OneOffTerm }) => {
  const saveOneOff = useSaveOneOffWindow(playerId);
  const [failure, setFailure] = useState<string>();
  const today = warsawDate();
  const form = useForm<SaveOneOffWindowInput>({
    resolver: zodResolver(saveOneOffWindowSchema),
    defaultValues: {
      date: term?.date ?? today,
      start: term?.start ?? DEFAULT_START,
      end: term?.end ?? DEFAULT_END,
      replaceWindowId: term?.id,
    },
  });
  const onError = (error: unknown) => {
    if (!applyFieldErrors(form, error)) {
      setFailure(failureMessage(error));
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
            <legend className="mb-1.5 text-body-sm font-bold">Kiedy?</legend>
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
              {longDate.format(toLocalDate(field.value))}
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
      {term && <EditNote />}
      {failure && (
        <Alert tone="error">
          <AlertTitle>{failure}</AlertTitle>
        </Alert>
      )}
      <SaveButton pending={saveOneOff.isPending} editing={Boolean(term)} />
    </form>
  );
};

type Kind = "weekly" | "once";

const KindTabs = ({ kind, onChange }: { kind: Kind; onChange: (kind: Kind) => void }) => (
  <div role="tablist" aria-label="Rodzaj terminu" className="flex rounded-full bg-selected p-1">
    {(
      [
        ["weekly", "Co tydzień"],
        ["once", "Jednorazowo"],
      ] as const
    ).map(([value, label]) => (
      <button
        key={value}
        type="button"
        role="tab"
        aria-selected={kind === value}
        className={cn(
          "h-10 flex-1 rounded-full text-body-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring",
          kind === value ? "bg-card shadow-card" : "text-muted-foreground",
        )}
        onClick={() => onChange(value)}
      >
        {label}
      </button>
    ))}
  </div>
);

const DESCRIPTIONS: Record<TermTarget["kind"], string | undefined> = {
  new: undefined,
  recurring: "Co tydzień",
  "one-off": "Jednorazowo",
};

interface TermDialogProps {
  target: TermTarget | null;
  playerId: string;
  onClose: () => void;
}

export const TermDialog = ({ target, playerId, onClose }: TermDialogProps) => {
  const [kind, setKind] = useState<Kind>("weekly");
  const editing = target !== null && target.kind !== "new";
  // Every new term starts on "Co tydzień", whatever was picked last time.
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
      title={editing ? "Zmień termin" : "Dodaj termin"}
      description={description}
    >
      <div className="flex flex-col gap-5">
        {target?.kind === "new" && <KindTabs kind={kind} onChange={setKind} />}
        {target?.kind === "recurring" && (
          <WeeklyForm group={target.group} playerId={playerId} onDone={close} />
        )}
        {target?.kind === "one-off" && (
          <OnceForm term={target.term} playerId={playerId} onDone={close} />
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
