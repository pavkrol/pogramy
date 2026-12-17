import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { LEVEL_ASSESSMENTS } from "@pogramy/validation";
import { useState } from "react";

import { FAILURE, inlineFailure } from "@/api/errors";
import type { Invitation } from "@/api/invitations/queries";
import { type Rating, useRate } from "@/api/ratings/mutations";
import type { LevelAssessment } from "@/api/ratings/queries";
import { Avatar } from "@/shared/components/avatar";
import { formatShortDay, toWarsawTime } from "@/shared/lib/dates";
import { LEVEL_CODES } from "@/shared/lib/player";
import { LEVEL_ASSESSMENT_LABELS } from "@/shared/lib/player-stats";
import { formatRange } from "@/shared/lib/time";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { RadioGroup, RadioGroupItem } from "@/shared/ui/radio-group";

const RATE_ERRORS = {
  get NOT_FOUND() {
    return t`Tej oceny już nie ma.`;
  },
  get INVALID_STATE() {
    return t`Ta ocena jest już zapisana albo wygasła.`;
  },
};

export interface RatingRequest {
  id: string;
  kind: Rating["kind"];
  invitation: Invitation;
}

// The other player of a finished game: who, when and where.
export const GamePlayer = ({
  invitation,
  player,
}: {
  invitation: Invitation;
  player: { displayName: string; photo?: { thumbnailUrl: string } | null };
}) => {
  const start = toWarsawTime(invitation.slotStart);
  const end = toWarsawTime(invitation.slotEnd);
  return (
    <div className="flex items-center gap-3.5 rounded-lg bg-card px-4 py-3.5 shadow-card">
      <Avatar src={player.photo?.thumbnailUrl} className="size-13" />
      <span className="flex min-w-0 flex-col">
        <span className="text-title-3">{player.displayName}</span>
        <span className="text-body-sm font-semibold tabular-nums">
          {formatShortDay(start.date).toLowerCase()}, {formatRange(start.minute, end.minute)}
        </span>
        <span className="text-body-sm text-muted-foreground">{invitation.club.name}</span>
      </span>
    </div>
  );
};

interface ChoiceProps<T extends string> {
  id: string;
  label: string;
  options: readonly T[];
  labels: Record<T, string>;
  value: T | null;
  onChange: (value: T) => void;
  isInline?: boolean;
}

const Choice = <T extends string>({
  id,
  label,
  options,
  labels,
  value,
  onChange,
  isInline = false,
}: ChoiceProps<T>) => (
  <div className="flex flex-col gap-0.5">
    <span id={id} className="text-body font-bold">
      {label}
    </span>
    <RadioGroup
      aria-labelledby={id}
      value={value}
      onValueChange={(next) => {
        const option = options.find((candidate) => candidate === next);
        if (option) {
          onChange(option);
        }
      }}
      className={isInline ? "flex-row gap-6" : undefined}
    >
      {options.map((option) => (
        <label
          key={option}
          className="flex min-h-11 min-w-24 items-center gap-3 text-body font-semibold"
        >
          <RadioGroupItem value={option} />
          {labels[option]}
        </label>
      ))}
    </RadioGroup>
  </div>
);

const ATTENDANCE = ["yes", "no"] as const;
const ATTENDANCE_LABELS = {
  get yes() {
    return t`Tak`;
  },
  get no() {
    return t`Nie`;
  },
};

interface RatingFormProps {
  request: RatingRequest;
  submitLabel: string;
  onSaved: () => void;
  onCancel: () => void;
}

// GAME-10, GAME-12, D-091: nothing chosen in advance; no level for a player who did not show up.
export const RatingForm = ({ request, submitLabel, onSaved, onCancel }: RatingFormProps) => {
  const rate = useRate();
  const isInviter = request.kind === "INVITER_RATES_INVITEE";
  const [attendance, setAttendance] = useState<(typeof ATTENDANCE)[number] | null>(null);
  const [level, setLevel] = useState<LevelAssessment | null>(null);
  const rated = isInviter ? request.invitation.invitee : request.invitation.inviter;
  const declared = rated.level ? LEVEL_CODES[rated.level] : undefined;
  const isLevelAsked = !isInviter || attendance === "yes";
  const isComplete = isInviter ? attendance === "no" || level !== null : level !== null;
  const failure = inlineFailure(rate.error, FAILURE.rate, RATE_ERRORS);

  const save = () => {
    const rating: Rating | null = isInviter
      ? attendance && {
          kind: "INVITER_RATES_INVITEE",
          id: request.id,
          attended: attendance === "yes",
          levelAssessment: attendance === "yes" ? (level ?? undefined) : undefined,
        }
      : level && { kind: "INVITEE_RATES_INVITER", id: request.id, levelAssessment: level };
    if (rating) {
      rate.mutate(rating, { onSuccess: onSaved });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <GamePlayer invitation={request.invitation} player={rated} />
      {isInviter && (
        <Choice
          id={`attendance-${request.id}`}
          label={t`Czy gracz pojawił się na meczu?`}
          options={ATTENDANCE}
          labels={ATTENDANCE_LABELS}
          value={attendance}
          onChange={setAttendance}
          isInline
        />
      )}
      {isLevelAsked && (
        <Choice
          id={`level-${request.id}`}
          label={
            declared
              ? t`Czy poziom zgadzał się z deklarowanym (${declared})?`
              : t`Czy poziom zgadzał się z deklarowanym?`
          }
          options={LEVEL_ASSESSMENTS}
          labels={LEVEL_ASSESSMENT_LABELS}
          value={level}
          onChange={setLevel}
        />
      )}
      <div className="sticky -bottom-8 -mx-5 -mb-8 flex flex-col gap-1 border-t border-border bg-background px-5 pt-3 pb-8 lg:bottom-0 lg:-mx-7 lg:mb-0 lg:px-7 lg:pb-0">
        {failure && (
          <Alert tone="error" className="mb-2">
            <AlertTitle>{failure}</AlertTitle>
          </Alert>
        )}
        <Button size="lg" disabled={!isComplete || rate.isPending} onClick={save}>
          {submitLabel}
        </Button>
        <Button variant="ghost" size="lg" onClick={onCancel}>
          <Trans>Anuluj</Trans>
        </Button>
      </div>
    </div>
  );
};
