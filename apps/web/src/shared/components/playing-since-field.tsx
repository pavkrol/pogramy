import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useState } from "react";
import type { FieldError as FormError } from "react-hook-form";

import { warsawToday } from "@/shared/lib/dates";
import { intlLocale } from "@/shared/lib/locale";
import { FieldDescription, FieldError } from "@/shared/ui/field";
import { Select } from "@/shared/ui/select";

// Month names in the active language, in the form used on their own („styczeń”, „January”).
const monthNames = () =>
  Array.from({ length: 12 }, (_, month) =>
    new Intl.DateTimeFormat(intlLocale(), { month: "long", timeZone: "UTC" }).format(
      new Date(Date.UTC(2000, month, 1)),
    ),
  );

const FIRST_PLAYING_YEAR = 1970;

const toDate = (year: string, month: string) =>
  year && month ? `${year}-${month.padStart(2, "0")}-01` : "";

interface PlayingSinceFieldProps {
  // "2023-03-01", or "" before both parts are chosen.
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  error?: FormError;
  description?: string;
}

export const PlayingSinceField = ({
  value,
  onChange,
  onBlur: blur,
  error,
  description,
}: PlayingSinceFieldProps) => {
  const [initialYear = "", initialMonth = ""] = value.split("-");
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth ? String(Number(initialMonth)) : "");
  const currentYear = warsawToday().getUTCFullYear();
  const years = Array.from(
    { length: currentYear - FIRST_PLAYING_YEAR + 1 },
    (_, index) => currentYear - index,
  );
  const invalid = Boolean(error);

  // Picking the month first must not flag the still-empty year; submitting reports an incomplete date.
  const onBlur = () => {
    if (year && month) {
      blur();
    }
  };

  const update = (nextYear: string, nextMonth: string) => {
    setYear(nextYear);
    setMonth(nextMonth);
    onChange(toDate(nextYear, nextMonth));
  };

  return (
    <fieldset
      className="flex flex-col gap-2"
      aria-describedby={
        description ? "playingSince-description playingSince-error" : "playingSince-error"
      }
    >
      <legend className="mb-2 text-body-sm font-bold">
        <Trans>Od kiedy grasz w padla?</Trans>
      </legend>
      <div className="grid grid-cols-[3fr_2fr] gap-2">
        <Select
          aria-label={t`Miesiąc`}
          aria-invalid={invalid}
          value={month}
          onChange={(event) => update(year, event.target.value)}
          onBlur={onBlur}
        >
          <option value="" disabled>
            <Trans>miesiąc</Trans>
          </option>
          {monthNames().map((name, index) => (
            <option key={name} value={String(index + 1)}>
              {name}
            </option>
          ))}
        </Select>
        <Select
          aria-label={t`Rok`}
          aria-invalid={invalid}
          value={year}
          onChange={(event) => update(event.target.value, month)}
          onBlur={onBlur}
        >
          <option value="" disabled>
            <Trans>rok</Trans>
          </option>
          {years.map((option) => (
            <option key={option} value={String(option)}>
              {option}
            </option>
          ))}
        </Select>
      </div>
      {description && (
        <FieldDescription id="playingSince-description">{description}</FieldDescription>
      )}
      <FieldError id="playingSince-error" errors={[error]} />
    </fieldset>
  );
};
