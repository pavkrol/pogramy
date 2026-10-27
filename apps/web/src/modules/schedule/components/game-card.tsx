import { Link } from "@tanstack/react-router";

import type { Invitation } from "@/api/invitations/queries";
import { formatRange } from "@/shared/lib/time";

interface GameCardProps {
  invitation: Invitation;
  viewerId: string;
  start: number;
  end: number;
}

// D-016: an accepted invitation, for both players; the other player's name opens the profile.
export const GameCard = ({ invitation, viewerId, start, end }: GameCardProps) => {
  const other = invitation.inviter.id === viewerId ? invitation.invitee : invitation.inviter;
  return (
    <article className="flex flex-col gap-0.5 rounded-md bg-card px-3 py-2.5 shadow-card">
      <span className="text-body-sm font-bold">
        <span className="tabular-nums">{formatRange(start, end)}</span> ·{" "}
        <Link
          to="/players/$playerId"
          params={{ playerId: other.id }}
          className="outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {other.displayName}
        </Link>
      </span>
      <span className="text-caption text-muted-foreground">
        Umówiona gra · {invitation.club.name}
      </span>
    </article>
  );
};
