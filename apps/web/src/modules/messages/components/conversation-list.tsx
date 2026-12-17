import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { Link } from "@tanstack/react-router";
import { Fragment } from "react";

import type { ConversationSummary } from "@/api/messages/queries";
import { Avatar } from "@/shared/components/avatar";
import { EmptyState } from "@/shared/components/empty-state";
import { EventTime } from "@/shared/components/event-time";
import { NewDot } from "@/shared/components/new-dot";
import { cn } from "@/shared/lib/utils";

import { previewOf } from "../lib/entries";
import { otherPlayerName } from "../lib/other-player";

interface ConversationRowProps {
  conversation: ConversationSummary;
  viewerId: string;
  isSelected: boolean;
}

const ConversationRow = ({ conversation, viewerId, isSelected }: ConversationRowProps) => {
  const { otherPlayer, hasUnread, lastActivityAt, lastMessage } = conversation;
  return (
    <Link
      to="/messages/$playerId"
      params={{ playerId: otherPlayer.id }}
      aria-current={isSelected ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 px-4 py-3.5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        isSelected ? "bg-selected" : "hover:bg-selected/60",
      )}
    >
      <Avatar
        src={otherPlayer.photo?.thumbnailUrl}
        className={cn(
          "size-11",
          otherPlayer.isUnavailable && "bg-neutral-subtle text-neutral-border",
        )}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-baseline gap-2">
          <span className="flex-1 truncate text-body font-bold">
            {otherPlayerName(otherPlayer)}
          </span>
          {lastActivityAt && (
            <span
              className={cn(
                "text-caption",
                hasUnread ? "font-bold text-foreground" : "font-medium text-muted-foreground",
              )}
            >
              <EventTime instant={lastActivityAt} />
            </span>
          )}
        </span>
        <span className="flex items-center gap-2">
          <span
            className={cn(
              "flex-1 truncate text-body-sm",
              hasUnread ? "font-bold text-foreground" : "font-medium text-muted-foreground",
            )}
          >
            {previewOf(lastMessage, viewerId)}
          </span>
          {hasUnread && <NewDot label={t`Nieprzeczytane`} />}
        </span>
      </span>
    </Link>
  );
};

interface ConversationListProps {
  conversations: ConversationSummary[];
  viewerId: string;
  selectedPlayerId?: string;
}

// D-081: one container, rows divided by a line that starts after the avatar.
export const ConversationList = ({
  conversations,
  viewerId,
  selectedPlayerId,
}: ConversationListProps) => (
  <nav
    aria-label={t`Rozmowy`}
    className="flex flex-col overflow-hidden rounded-lg bg-card shadow-card"
  >
    {conversations.map((conversation, index) => (
      <Fragment key={conversation.otherPlayer.id}>
        {index > 0 && <span aria-hidden className="ml-18 h-px bg-border" />}
        <ConversationRow
          conversation={conversation}
          viewerId={viewerId}
          isSelected={conversation.otherPlayer.id === selectedPlayerId}
        />
      </Fragment>
    ))}
  </nav>
);

export const EmptyConversations = () => (
  <EmptyState illustration="noMessages" title={t`Brak`}>
    <Trans>Nie masz żadnych wiadomości.</Trans>
  </EmptyState>
);
