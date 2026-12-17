import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import type { RelatedPlayer } from "@/api/relationships/queries";
import { Avatar } from "@/shared/components/avatar";
import { playerMeta } from "@/shared/lib/player";

interface RelatedPlayerRowProps {
  player: RelatedPlayer;
  action?: ReactNode;
  children?: ReactNode;
}

// The name opens the profile; actions sit above the link so they stay tappable.
export const RelatedPlayerRow = ({ player, action, children }: RelatedPlayerRowProps) => (
  <li className="relative flex flex-col gap-3 rounded-lg bg-card p-4 shadow-card">
    <div className="flex items-center gap-3">
      <Avatar src={player.photo?.thumbnailUrl} className="size-11" />
      <span className="flex min-w-0 flex-1 flex-col">
        <Link
          to="/players/$playerId"
          params={{ playerId: player.id }}
          className="text-body-lg outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring"
        >
          {player.displayName}
        </Link>
        <span className="text-body-sm text-muted-foreground">{playerMeta(player)}</span>
      </span>
      {action !== undefined && <div className="relative">{action}</div>}
    </div>
    {children !== undefined && <div className="relative">{children}</div>}
  </li>
);
