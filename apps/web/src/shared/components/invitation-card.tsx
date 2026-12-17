import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { Link } from "@tanstack/react-router";
import { CalendarDays, MessageSquareText } from "lucide-react";
import { useState } from "react";

import { FAILURE, inlineFailure } from "@/api/errors";
import { useAcceptInvitation, useDeclineInvitation } from "@/api/invitations/mutations";
import type { Invitation } from "@/api/invitations/queries";
import { Avatar } from "@/shared/components/avatar";
import { CancelSheet } from "@/shared/components/cancel-sheet";
import { formatShortDay, toWarsawTime } from "@/shared/lib/dates";
import { formatRange } from "@/shared/lib/time";
import { showToast } from "@/shared/lib/toasts";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button, buttonVariants } from "@/shared/ui/button";

const ANSWER_ERRORS = {
  get SLOT_TAKEN() {
    return t`Masz już umówioną grę w tym czasie.`;
  },
  get INVALID_STATE() {
    return t`To zaproszenie jest już nieaktualne.`;
  },
  get NOT_FOUND() {
    return t`To zaproszenie jest już nieaktualne.`;
  },
  get SLOT_IN_PAST() {
    return t`Ten termin już się zaczął.`;
  },
};

interface InvitationCardProps {
  invitation: Invitation;
  viewerId: string;
  // On the invitations screen the card needs the day; on Start the timeline day shows it.
  hasDate: boolean;
  // „Nowe” stays for the visit in which the invitation was first seen (D-078).
  isNew: boolean;
}

// GAME-04, GAME-05, GAME-06, D-078: the same card will show in the conversation and in notifications.
export const InvitationCard = ({ invitation, viewerId, hasDate, isNew }: InvitationCardProps) => {
  const accept = useAcceptInvitation();
  const decline = useDeclineInvitation();
  const [isCancelling, setIsCancelling] = useState(false);
  const isReceived = invitation.invitee.id === viewerId;
  const other = isReceived ? invitation.inviter : invitation.invitee;
  const start = toWarsawTime(invitation.slotStart);
  const end = toWarsawTime(invitation.slotEnd);
  const range = formatRange(start.minute, end.minute);
  const failure = inlineFailure(
    accept.error ?? decline.error,
    FAILURE.answerInvitation,
    ANSWER_ERRORS,
  );
  const isPending = accept.isPending || decline.isPending;

  return (
    <article className="flex flex-col gap-2 rounded-md border-2 border-dashed border-pending-border bg-card p-3">
      <div className="flex items-center gap-2.5">
        <Link to="/players/$playerId" params={{ playerId: other.id }} tabIndex={-1} aria-hidden>
          <Avatar src={other.photo?.thumbnailUrl} className="size-11" />
        </Link>
        <span className="flex min-w-0 flex-col">
          <span className="flex items-center gap-2">
            <Link
              to="/players/$playerId"
              params={{ playerId: other.id }}
              className="text-body-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {other.displayName}
            </Link>
            {isNew && (
              <Badge>
                <Trans>Nowe</Trans>
              </Badge>
            )}
          </span>
          <span className="text-body-sm text-muted-foreground">
            {isReceived ? t`Zaprasza Cię` : t`Czeka na odpowiedź`} · {invitation.club.name}
          </span>
        </span>
        <Link
          to="/messages/$playerId"
          params={{ playerId: other.id }}
          aria-label={`Napisz do: ${other.displayName}`}
          className={cn(buttonVariants({ variant: "secondary", size: "icon" }), "ml-auto shrink-0")}
        >
          <MessageSquareText className="size-5" aria-hidden />
        </Link>
      </div>
      <span className="flex items-center gap-1.5 text-body-sm font-bold tabular-nums">
        <CalendarDays aria-hidden className="size-4 text-muted-foreground" />
        {hasDate ? `${formatShortDay(start.date)}, ${range}` : range}
      </span>
      {isReceived && (
        <>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              className="flex-1"
              disabled={isPending}
              onClick={() =>
                decline.mutate(invitation.id, {
                  onSuccess: () => showToast({ tone: "success", title: t`Zaproszenie odrzucone` }),
                })
              }
            >
              <Trans>Odrzuć</Trans>
            </Button>
            <Button
              className="flex-1"
              disabled={isPending}
              onClick={() =>
                accept.mutate(invitation.id, {
                  onSuccess: () => showToast({ tone: "success", title: t`Zaproszenie przyjęte` }),
                })
              }
            >
              <Trans>Przyjmij</Trans>
            </Button>
          </div>
          {failure && <p className="text-body-sm text-error-text">{failure}</p>}
        </>
      )}
      {!isReceived && (
        <Button variant="ghost" onClick={() => setIsCancelling(true)}>
          <Trans>Odwołaj</Trans>
        </Button>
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
