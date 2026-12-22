import type { Db } from "../db.js";
import type {
  Invitation,
  NotificationEvent,
  NotificationType,
  Prisma,
} from "../generated/prisma/client.js";
import { DomainError } from "../graphql/errors.js";

const DAY_MS = 24 * 60 * 60 * 1000;
export const RETENTION_DAYS = 30;
export const MAX_LISTED = 100;
// D-096: a message that waits unread this long gets one email.
export const MESSAGE_EMAIL_DELAY_MS = 10 * 60 * 1000;

// D-096: the events that also go out by email; the rest shows only in the app.
const EMAILED: readonly NotificationEvent[] = [
  "INVITATION_RECEIVED",
  "INVITATION_ACCEPTED",
  "GAME_CANCELLED",
  "GAME_REMINDER",
  "REPORT_RESOLVED",
  "NEW_MESSAGE",
  "DESCRIPTION_REJECTED",
  "DESCRIPTION_APPROVED",
  "PHOTO_REJECTED",
  "PHOTO_APPROVED",
];

// D-052: the setting that turns an event's email off; REPORT_RESOLVED and content decisions (D-105) are always sent.
export const SETTING_OF: Partial<Record<NotificationEvent, NotificationType>> = {
  INVITATION_RECEIVED: "INVITATION_RECEIVED",
  INVITATION_ACCEPTED: "INVITATION_ANSWERED",
  GAME_CANCELLED: "INVITATION_CANCELLED",
  GAME_REMINDER: "GAME_REMINDER",
  NEW_MESSAGE: "INVITATION_MESSAGE",
};

// D-053, and types whose features do not exist yet.
const SWITCHABLE: readonly NotificationType[] = [
  "INVITATION_RECEIVED",
  "INVITATION_ANSWERED",
  "INVITATION_CANCELLED",
  "INVITATION_MESSAGE",
  "GAME_REMINDER",
];

interface NewNotification {
  event: NotificationEvent;
  recipientId: string;
  actorId?: string;
  invitationId?: string;
  reportId?: string;
  conversationId?: string;
  descriptionId?: string;
  photoId?: string;
  // Tells apart repeats of one event for the same subject, e.g. each unread streak of a conversation.
  round?: string;
  emailDueAt?: Date;
}

// D-044: in the caller's transaction; the unique key drops a repeat.
export const notify = (
  tx: Db | Prisma.TransactionClient,
  items: NewNotification[],
  now = new Date(),
) =>
  tx.notification.createMany({
    data: items.map(({ round, emailDueAt, ...item }) => ({
      ...item,
      dedupeKey: [
        item.event,
        item.invitationId ??
          item.reportId ??
          item.conversationId ??
          item.descriptionId ??
          item.photoId,
        item.recipientId,
        ...(round ? [round] : []),
      ].join(":"),
      emailDueAt: EMAILED.includes(item.event) ? (emailDueAt ?? now) : null,
      createdAt: now,
    })),
    skipDuplicates: true,
  });

type Parties = Pick<Invitation, "id" | "inviterId" | "inviteeId">;

const otherParty = (invitation: Parties, playerId: string) =>
  invitation.inviterId === playerId ? invitation.inviteeId : invitation.inviterId;

// An event about an invitation, told to the party who did not cause it.
export const notifyOtherParty = (
  tx: Prisma.TransactionClient,
  event: NotificationEvent,
  invitations: Parties[],
  actorId: string,
  now = new Date(),
) =>
  notify(
    tx,
    invitations.map((invitation) => ({
      event,
      recipientId: otherParty(invitation, actorId),
      actorId,
      invitationId: invitation.id,
    })),
    now,
  );

// D-037: call before the rows change; a game and an unanswered invitation read differently.
export const notifyCancelled = async (
  tx: Prisma.TransactionClient,
  invitations: (Parties & Pick<Invitation, "status">)[],
  actorId: string,
  now = new Date(),
) => {
  const games = invitations.filter((invitation) => invitation.status === "ACCEPTED");
  const pending = invitations.filter((invitation) => invitation.status === "PENDING");
  await notifyOtherParty(tx, "GAME_CANCELLED", games, actorId, now);
  await notifyOtherParty(tx, "INVITATION_WITHDRAWN", pending, actorId, now);
};

const listed = (viewerId: string, now: Date): Prisma.NotificationWhereInput => ({
  recipientId: viewerId,
  event: { not: "NEW_MESSAGE" },
  createdAt: { gt: new Date(now.getTime() - RETENTION_DAYS * DAY_MS) },
});

export const listNotifications = (db: Db, viewerId: string, now = new Date()) =>
  db.notification.findMany({
    where: listed(viewerId, now),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: MAX_LISTED,
  });

export const hasUnreadNotifications = async (db: Db, viewerId: string, now = new Date()) =>
  (await db.notification.findFirst({
    where: { ...listed(viewerId, now), readAt: null },
    select: { id: true },
  })) !== null;

// SR-AUTHZ-03: only the viewer's own rows; ids of others change nothing.
export const markNotificationsRead = async (db: Db, viewerId: string, ids?: string[] | null) => {
  await db.notification.updateMany({
    where: { recipientId: viewerId, readAt: null, ...(ids && { id: { in: ids } }) },
    data: { readAt: new Date() },
  });
  return true;
};

// SYS-02: two hours before the slot, on the half-hour step slots start on.
export const remindOfGames = async (db: Db, now = new Date()) => {
  const games = await db.invitation.findMany({
    where: {
      status: "ACCEPTED",
      slotStart: {
        gt: new Date(now.getTime() + 90 * 60 * 1000),
        lte: new Date(now.getTime() + 121 * 60 * 1000),
      },
    },
    select: { id: true, inviterId: true, inviteeId: true },
  });
  const { count } = await notify(
    db,
    games.flatMap((game) => [
      {
        event: "GAME_REMINDER" as const,
        recipientId: game.inviterId,
        actorId: game.inviteeId,
        invitationId: game.id,
      },
      {
        event: "GAME_REMINDER" as const,
        recipientId: game.inviteeId,
        actorId: game.inviterId,
        invitationId: game.id,
      },
    ]),
    now,
  );
  return count;
};

// D-048, D-096
export const deleteOldNotifications = async (db: Db, now = new Date()) =>
  (
    await db.notification.deleteMany({
      where: { createdAt: { lte: new Date(now.getTime() - RETENTION_DAYS * DAY_MS) } },
    })
  ).count;

// ACC-08, D-052
export const notificationSettings = (disabled: readonly NotificationType[]) =>
  SWITCHABLE.map((type) => ({ type, enabled: !disabled.includes(type) }));

export const setNotificationEnabled = async (
  db: Db,
  viewerId: string,
  type: NotificationType,
  isEnabled: boolean,
) => {
  if (!SWITCHABLE.includes(type)) {
    throw new DomainError("VALIDATION_FAILED");
  }
  const { disabledNotificationTypes: disabled } = await db.player.findUniqueOrThrow({
    where: { id: viewerId },
    select: { disabledNotificationTypes: true },
  });
  const next = isEnabled
    ? disabled.filter((item) => item !== type)
    : [...new Set([...disabled, type])];
  await db.player.update({ where: { id: viewerId }, data: { disabledNotificationTypes: next } });
  return notificationSettings(next);
};
