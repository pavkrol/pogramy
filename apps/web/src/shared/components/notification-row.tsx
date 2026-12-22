import { t } from "@lingui/core/macro";
import { Link } from "@tanstack/react-router";
import {
  CircleCheck,
  CircleX,
  Clock,
  type LucideIcon,
  Mail,
  MessageSquareText,
  Shield,
  Star,
  UserRoundCheck,
  UserRoundPlus,
  UserRoundX,
} from "lucide-react";

import type { Notification } from "@/api/notifications/queries";
import { EventTime } from "@/shared/components/event-time";
import { NewDot } from "@/shared/components/new-dot";
import {
  NOTIFICATION_TITLES,
  notificationDetails,
  notificationTarget,
} from "@/shared/lib/notification-text";
import { cn } from "@/shared/lib/utils";

const ICONS: Record<Notification["event"], LucideIcon> = {
  INVITATION_RECEIVED: Mail,
  INVITATION_ACCEPTED: CircleCheck,
  INVITATION_DECLINED: CircleX,
  INVITATION_WITHDRAWN: CircleX,
  GAME_CANCELLED: CircleX,
  GAME_REMINDER: Clock,
  RATING_REQUEST: Star,
  MARKED_ABSENT: UserRoundX,
  REPORT_RESOLVED: Shield,
  NEW_MESSAGE: MessageSquareText,
  FRIEND_REQUEST_RECEIVED: UserRoundPlus,
  FRIEND_REQUEST_ACCEPTED: UserRoundCheck,
  DESCRIPTION_REJECTED: CircleX,
  DESCRIPTION_APPROVED: CircleCheck,
  PHOTO_REJECTED: CircleX,
  PHOTO_APPROVED: CircleCheck,
};

const ROW =
  "flex w-full items-center gap-3 px-4 py-3.5 text-left outline-none hover:bg-selected/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset";

interface NotificationRowProps {
  notification: Notification;
  onOpen: () => void;
}

// D-096: phones put the time under the text; wider screens next to the title.
export const NotificationRow = ({ notification, onOpen }: NotificationRowProps) => {
  const { event, isRead, createdAt } = notification;
  const Icon = ICONS[event];
  const target = notificationTarget(event);
  const tone = isRead ? "font-medium text-muted-foreground" : "font-bold text-foreground";
  const content = (
    <>
      <span
        aria-hidden
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-selected"
      >
        <Icon className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-baseline gap-2">
          <span className="flex-1 truncate text-body font-bold">{NOTIFICATION_TITLES[event]}</span>
          <span className={cn("hidden text-caption md:inline", tone)}>
            <EventTime instant={createdAt} />
          </span>
          {!isRead && <NewDot label={t`Nieprzeczytane`} className="self-center md:hidden" />}
        </span>
        <span className="flex items-center gap-2">
          <span className={cn("flex-1 truncate text-body-sm", tone)}>
            {notificationDetails(notification)}
          </span>
          {!isRead && <NewDot label={t`Nieprzeczytane`} className="hidden md:block" />}
        </span>
        <span className={cn("text-caption md:hidden", tone)}>
          <EventTime instant={createdAt} />
        </span>
      </span>
    </>
  );
  return target ? (
    <Link to={target} className={ROW} onClick={onOpen}>
      {content}
    </Link>
  ) : (
    <button type="button" className={ROW} onClick={onOpen}>
      {content}
    </button>
  );
};
