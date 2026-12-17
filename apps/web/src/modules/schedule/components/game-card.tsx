import { t } from "@lingui/core/macro";
import { Plural, Trans } from "@lingui/react/macro";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { FAILURE, inlineFailure } from "@/api/errors";
import { useCompleteTeam } from "@/api/invitations/mutations";
import type { Invitation } from "@/api/invitations/queries";
import { Avatar } from "@/shared/components/avatar";
import { CancelSheet } from "@/shared/components/cancel-sheet";
import { formatRange } from "@/shared/lib/time";
import { showToast } from "@/shared/lib/toasts";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button, buttonVariants } from "@/shared/ui/button";

import { RatingSheet } from "./rating-sheet";

const COMPLETE_ERRORS = {
  get NO_ACCEPTED_INVITATION() {
    return t`Ta gra jest już nieaktualna.`;
  },
  get NOT_FOUND() {
    return t`Ta gra jest już nieaktualna.`;
  },
  get SLOT_IN_PAST() {
    return t`Ten termin już się zaczął.`;
  },
};

// GAME-07, D-040
const TeamComplete = ({ gameId, waiting }: { gameId: string; waiting: number }) => {
  const completeTeam = useCompleteTeam();
  const failure = inlineFailure(completeTeam.error, FAILURE.completeTeam, COMPLETE_ERRORS);
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-2.5">
      <p className="text-caption text-muted-foreground">
        <Plural
          value={waiting}
          one="# zaproszenie na ten termin czeka na odpowiedź. „Mam komplet” odwoła je jako nieaktualne."
          few="# zaproszenia na ten termin czekają na odpowiedź. „Mam komplet” odwoła je jako nieaktualne."
          many="# zaproszeń na ten termin czeka na odpowiedź. „Mam komplet” odwoła je jako nieaktualne."
          other="# zaproszenia na ten termin czeka na odpowiedź. „Mam komplet” odwoła je jako nieaktualne."
        />
      </p>
      <Button
        variant="secondary"
        size="sm"
        disabled={completeTeam.isPending}
        onClick={() =>
          completeTeam.mutate(gameId, {
            onSuccess: () =>
              showToast({ tone: "success", title: t`Pozostałe zaproszenia odwołane` }),
          })
        }
      >
        <Trans>Mam komplet — odwołaj pozostałe</Trans>
      </Button>
      {failure && <p className="text-body-sm text-error-text">{failure}</p>}
      <Link
        to="/invitations"
        search={{ tab: "sent" }}
        className={cn(buttonVariants({ variant: "link", size: "sm" }), "self-center")}
      >
        <Trans>Zobacz zaproszenia</Trans>
      </Link>
    </div>
  );
};

interface GameCardProps {
  invitation: Invitation;
  viewerId: string;
  start: number;
  end: number;
  isToday: boolean;
  isNew: boolean;
  // The inviter's pending invitations for the same slot (GAME-07).
  waiting: number;
}

// D-016, D-079, D-085: an accepted invitation, for both players; the other player opens the profile.
export const GameCard = ({
  invitation,
  viewerId,
  start,
  end,
  isToday,
  isNew,
  waiting,
}: GameCardProps) => {
  const [isCancelling, setIsCancelling] = useState(false);
  const [isRating, setIsRating] = useState(false);
  const other = invitation.inviter.id === viewerId ? invitation.invitee : invitation.inviter;
  // SYS-03: after the slot the card asks for the viewer's rating instead of offering to cancel.
  const [openedAt] = useState(() => Date.now());
  const hasEnded = new Date(invitation.slotEnd).getTime() <= openedAt;
  const rating = invitation.myRating?.status === "REQUESTED" ? invitation.myRating : null;
  return (
    <article className="flex flex-col gap-2 rounded-lg bg-card px-4 pt-3.5 pb-2 shadow-card">
      <div className="flex items-center gap-3">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-2 text-caption font-bold text-muted-foreground">
            {hasEnded ? t`Gra zakończona` : isToday ? t`Dziś · umówiona gra` : t`Umówiona gra`}
            {isNew && (
              <Badge>
                <Trans>Nowe</Trans>
              </Badge>
            )}
          </span>
          <span className="text-game-time tabular-nums">{formatRange(start, end)}</span>
          <span className="text-body-sm">
            <Link
              to="/players/$playerId"
              params={{ playerId: other.id }}
              className="outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {other.displayName}
            </Link>{" "}
            · {invitation.club.name}
          </span>
        </span>
        <Link to="/players/$playerId" params={{ playerId: other.id }} tabIndex={-1} aria-hidden>
          <Avatar src={other.photo?.thumbnailUrl} className="size-11" />
        </Link>
      </div>
      {!hasEnded && (
        <Button
          variant="ghost"
          size="sm"
          className="self-end"
          onClick={() => setIsCancelling(true)}
        >
          <Trans>Odwołaj</Trans>
        </Button>
      )}
      {rating && (
        <div className="border-t border-border pt-3 pb-1.5">
          <Button variant="secondary" className="w-full" onClick={() => setIsRating(true)}>
            <Trans>Oceń grę</Trans>
          </Button>
        </div>
      )}
      {!hasEnded && waiting > 0 && <TeamComplete gameId={invitation.id} waiting={waiting} />}
      {isRating && rating && (
        <RatingSheet
          request={{ id: rating.id, kind: rating.kind, invitation }}
          onClose={() => setIsRating(false)}
        />
      )}
      {isCancelling && (
        <CancelSheet
          invitation={invitation}
          viewerId={viewerId}
          onClose={() => setIsCancelling(false)}
        />
      )}
    </article>
  );
};
