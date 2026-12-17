import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { sendInvitationSchema } from "@pogramy/validation";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useId, useState } from "react";

import { type Club, clubsQuery } from "@/api/clubs/queries";
import { FAILURE, inlineFailure } from "@/api/errors";
import { useSendInvitation } from "@/api/invitations/mutations";
import { Avatar } from "@/shared/components/avatar";
import { DayField } from "@/shared/components/day-field";
import { SheetDialog } from "@/shared/components/sheet-dialog";
import { TimeSelect } from "@/shared/components/time-select";
import { groupByCity, matchesSearch } from "@/shared/lib/clubs";
import { type PlayerLevel, playerMeta, type PreferredSide } from "@/shared/lib/player";
import { formatRange, type Interval } from "@/shared/lib/time";
import { showToast } from "@/shared/lib/toasts";
import { Alert, AlertTitle } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { FieldError } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Select } from "@/shared/ui/select";

const SEND_ERRORS = {
  get SLOT_IN_PAST() {
    return t`Ten termin już się zaczął. Wybierz późniejszą godzinę.`;
  },
  get DUPLICATE_INVITATION() {
    return t`Masz już zaproszenie do tej osoby na ten czas.`;
  },
  get REINVITE_NOT_ALLOWED() {
    return t`Twoje zaproszenie na ten czas zostało już odrzucone. Wybierz inne godziny.`;
  },
  get TOO_MANY_PENDING_INVITATIONS() {
    return t`Masz już 3 zaproszenia czekające na odpowiedź tej osoby.`;
  },
  get RATE_LIMITED() {
    return t`Za dużo zaproszeń w krótkim czasie. Spróbuj ponownie za godzinę.`;
  },
  get NOT_FOUND() {
    return t`Nie można zaprosić tej osoby.`;
  },
  get BLOCKED() {
    return t`Ta osoba jest przez Ciebie zablokowana.`;
  },
};

export interface InvitedPlayer {
  id: string;
  displayName: string;
  level: PlayerLevel | null;
  preferredSide: PreferredSide | null;
  photo?: { thumbnailUrl: string } | null;
}

interface Draft {
  date?: string;
  start?: number;
  end?: number;
  clubId?: string;
}

type FieldErrors = Partial<Record<keyof Draft, string>>;

const checkDraft = (inviteeId: string, draft: Draft) => {
  const result = sendInvitationSchema.safeParse({ inviteeId, ...draft });
  if (result.success) {
    return { input: result.data };
  }
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (
      (field === "date" || field === "start" || field === "end" || field === "clubId") &&
      !errors[field]
    ) {
      errors[field] = issue.message;
    }
  }
  return { errors };
};

const fieldError = (message?: string) => [message ? { message } : undefined];

const OtherClubs = ({ onPick }: { onPick: (club: Club) => void }) => {
  const [search, setSearch] = useState("");
  const { data: clubs = [] } = useQuery(clubsQuery);
  const groups = groupByCity(clubs.filter((club) => matchesSearch(club, search)));

  return (
    <div className="flex flex-col gap-5">
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          enterKeyHint="search"
          aria-label={t`Szukaj klubu`}
          placeholder={t`Szukaj klubu albo miejscowości`}
          className="pl-11.5"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      {groups.length === 0 && (
        <p className="py-4 text-center text-body-sm text-muted-foreground">
          <Trans>Nie znaleźliśmy takiego klubu.</Trans>
        </p>
      )}
      {groups.map((group) => (
        <section key={group.city} className="flex flex-col gap-2" aria-label={group.city}>
          <h3 className="pl-1 text-eyebrow text-muted-foreground uppercase">{group.city}</h3>
          <ul className="overflow-hidden rounded-lg bg-card shadow-card">
            {group.clubs.map((club) => (
              <li key={club.id} className="border-b border-border last:border-b-0">
                <button
                  type="button"
                  onClick={() => onPick(club)}
                  className="flex min-h-16 w-full flex-col justify-center gap-0.5 px-4 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  <span className="text-body font-bold">{club.name}</span>
                  {club.address && (
                    <span className="text-caption text-muted-foreground">{club.address}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
};

const OTHER_CLUB = "other";

interface ClubSelectProps {
  clubs: Club[];
  value?: string;
  onChange: (clubId: string) => void;
  onPickOther: () => void;
  error?: string;
}

// The viewer's clubs, and „Inny klub…” opens the list of all active clubs (D-075).
const ClubSelect = ({ clubs, value, onChange, onPickOther, error }: ClubSelectProps) => {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-body-sm font-bold">
        <Trans>Klub</Trans>
      </label>
      <Select
        id={id}
        value={value ?? ""}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => {
          if (event.target.value === OTHER_CLUB) {
            onPickOther();
          } else {
            onChange(event.target.value);
          }
        }}
      >
        <option value="" disabled>
          <Trans>Wybierz</Trans>
        </option>
        {clubs.map((club) => (
          <option key={club.id} value={club.id}>
            {club.name}
          </option>
        ))}
        <option value={OTHER_CLUB}>
          <Trans>Inny klub…</Trans>
        </option>
      </Select>
      <FieldError id={`${id}-error`} errors={fieldError(error)} />
    </div>
  );
};

interface InviteSheetProps {
  player: InvitedPlayer;
  clubs: Club[];
  date?: string;
  // The player's free time on that day, when the screen knows it (the slot search).
  free?: { date: string; intervals: Interval[] };
  onClose: () => void;
}

// GAME-03, D-075: always a specific slot; the day can come from the search, the hours never do.
export const InviteSheet = ({ player, clubs, date, free, onClose }: InviteSheetProps) => {
  const [draft, setDraft] = useState<Draft>({ date });
  const [otherClub, setOtherClub] = useState<Club>();
  const [isPickingClub, setIsPickingClub] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const send = useSendInvitation();
  const sendFailure = inlineFailure(send.error, FAILURE.sendInvitation, SEND_ERRORS);

  const change = (next: Draft) => {
    setDraft({ ...draft, ...next });
    setErrors({});
    send.reset();
  };

  const submit = () => {
    const check = checkDraft(player.id, draft);
    if (!check.input) {
      setErrors(check.errors);
      return;
    }
    send.mutate(check.input, {
      onSuccess: () => {
        showToast({ tone: "success", title: t`Zaproszenie wysłane` });
        onClose();
      },
    });
  };

  return (
    <SheetDialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      title={isPickingClub ? t`Inny klub` : t`Zaproś do gry`}
      onBack={isPickingClub ? () => setIsPickingClub(false) : undefined}
    >
      {isPickingClub ? (
        <OtherClubs
          onPick={(club) => {
            if (!clubs.some((own) => own.id === club.id)) {
              setOtherClub(club);
            }
            change({ clubId: club.id });
            setIsPickingClub(false);
          }}
        />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <Avatar src={player.photo?.thumbnailUrl} className="size-11" />
            <span className="flex min-w-0 flex-col">
              <span className="text-body-lg">{player.displayName}</span>
              <span className="text-body-sm text-muted-foreground">{playerMeta(player)}</span>
            </span>
          </div>
          <section className="flex flex-col gap-3" aria-label={t`Termin`}>
            <h3 className="text-eyebrow text-muted-foreground uppercase">
              <Trans>Termin</Trans>
            </h3>
            <DayField date={draft.date} onDateChange={(next) => change({ date: next })} />
            <FieldError errors={fieldError(errors.date)} />
            <div className="grid grid-cols-2 gap-2.5">
              <TimeSelect
                name="start"
                value={draft.start}
                onChange={(start) => change({ start })}
                error={errors.start ? { type: "validate", message: errors.start } : undefined}
              />
              <TimeSelect
                name="end"
                value={draft.end}
                onChange={(end) => change({ end })}
                error={errors.end ? { type: "validate", message: errors.end } : undefined}
              />
            </div>
            {free && free.date === draft.date && free.intervals.length > 0 && (
              <p className="text-body-sm text-muted-foreground tabular-nums">
                <Trans>
                  {player.displayName} ma wolne{" "}
                  {free.intervals
                    .map((interval) => formatRange(interval.start, interval.end))
                    .join(", ")}
                  .
                </Trans>
              </p>
            )}
          </section>
          <div className="border-t border-border pt-4">
            <ClubSelect
              clubs={[...clubs, ...(otherClub ? [otherClub] : [])]}
              value={draft.clubId}
              onChange={(clubId) => change({ clubId })}
              onPickOther={() => setIsPickingClub(true)}
              error={errors.clubId}
            />
          </div>
          <div className="sticky -bottom-8 -mx-5 -mb-8 flex flex-col gap-3 border-t border-border bg-background px-5 pt-3 pb-8 lg:bottom-0 lg:-mx-7 lg:mb-0 lg:px-7 lg:pb-0">
            {sendFailure && (
              <Alert tone="error">
                <AlertTitle>{sendFailure}</AlertTitle>
              </Alert>
            )}
            <Button size="lg" disabled={send.isPending} onClick={submit}>
              <Trans>Wyślij zaproszenie</Trans>
            </Button>
          </div>
        </div>
      )}
    </SheetDialog>
  );
};
