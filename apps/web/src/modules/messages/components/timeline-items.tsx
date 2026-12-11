import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { Link } from "@tanstack/react-router";
import { CalendarDays } from "lucide-react";

import { formatShortDay, toWarsawTime } from "@/shared/lib/dates";
import { formatRange } from "@/shared/lib/time";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";

import { invitationStatus, type TimelineItem } from "../lib/entries";

export const DaySeparator = ({ label }: { label: string }) => (
  <div role="separator" className="self-center pt-2 text-caption font-bold text-muted-foreground">
    {label}
  </div>
);

type MessageItem = Omit<Extract<TimelineItem, { kind: "message" }>, "kind" | "key">;

// D-081: the viewer's messages on the right, the other player's on the left.
export const MessageBubble = ({ message, isMine, isLastInSeries, time }: MessageItem) => (
  <div
    className={cn(
      "flex max-w-4/5 flex-col gap-1",
      isMine ? "self-end items-end" : "self-start items-start",
    )}
  >
    {message.body === null ? (
      <p className="px-1 py-1 text-body text-muted-foreground italic">
        <Trans>Wiadomość usunięta</Trans>
      </p>
    ) : (
      <p
        className={cn(
          "rounded-lg px-3.5 py-2.5 text-body whitespace-pre-wrap break-words",
          isMine ? "bg-primary text-primary-foreground" : "bg-card shadow-card",
          isLastInSeries && (isMine ? "rounded-br-xs" : "rounded-bl-xs"),
        )}
      >
        {message.body}
      </p>
    )}
    {isLastInSeries && <span className="px-1 text-caption text-muted-foreground">{time}</span>}
  </div>
);

type InvitationItem = Extract<TimelineItem, { kind: "invitation" }>["invitation"];

// D-081: who, when, where and the current status; only a pending one links to „Zaproszenia”.
export const InvitationEntry = ({
  invitation,
  viewerId,
}: {
  invitation: InvitationItem;
  viewerId: string;
}) => {
  const start = toWarsawTime(invitation.slotStart);
  const end = toWarsawTime(invitation.slotEnd);
  const isSent = invitation.inviter.id === viewerId;
  const status = invitationStatus(invitation);
  return (
    <div className="flex w-70 max-w-full flex-col gap-1 self-center rounded-md bg-card px-3.5 py-3 text-center shadow-card">
      <span className="flex items-center justify-center gap-1.5 text-body-sm font-bold">
        <CalendarDays aria-hidden className="size-4 text-muted-foreground" />
        {isSent ? t`Zapraszasz do gry` : `${invitation.inviter.displayName} zaprasza do gry`}
      </span>
      <span className="text-caption text-muted-foreground tabular-nums">
        {formatShortDay(start.date)}, {formatRange(start.minute, end.minute)} ·{" "}
        {invitation.club.name}
      </span>
      <Badge tone={status.tone} className="mt-0.5 self-center">
        {status.label}
      </Badge>
      {invitation.status === "PENDING" && (
        <Link
          to="/invitations"
          search={{ tab: isSent ? "sent" : undefined }}
          className="self-center text-caption font-bold underline underline-offset-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Trans>Zobacz zaproszenia</Trans>
        </Link>
      )}
    </div>
  );
};
