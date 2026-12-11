import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { MessageSquareText } from "lucide-react";

import type { Invitation } from "@/api/invitations/queries";
import { formatRange } from "@/shared/lib/time";
import { Badge } from "@/shared/ui/badge";

interface ClosedCardProps {
  invitation: Invitation;
  viewerId: string;
  start: number;
  end: number;
  isNew: boolean;
}

// D-079: a game or invitation the other party cancelled, until its slot starts.
export const ClosedCard = ({ invitation, viewerId, start, end, isNew }: ClosedCardProps) => {
  const other = invitation.inviter.id === viewerId ? invitation.invitee : invitation.inviter;
  return (
    <article className="flex flex-col gap-1.5 rounded-md border border-border bg-neutral-subtle px-3 py-2.5">
      <span className="flex items-center gap-2 text-body-sm font-bold text-muted-foreground">
        <span>
          <span className="line-through tabular-nums">{formatRange(start, end)}</span> ·{" "}
          {other.displayName}
        </span>
        {isNew && (
          <Badge>
            <Trans>Nowe</Trans>
          </Badge>
        )}
      </span>
      <span className="text-caption text-muted-foreground">
        {invitation.reason === "SLOT_FILLED" ? t`Skład już pełny` : t`Odwołane`} ·{" "}
        {invitation.club.name}
      </span>
      {invitation.cancellationMessage && (
        <p className="flex items-start gap-2 self-start rounded-md bg-card px-3 py-2 text-caption break-words whitespace-pre-line text-foreground">
          <MessageSquareText aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          {invitation.cancellationMessage}
        </p>
      )}
    </article>
  );
};
