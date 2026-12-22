import type { FastifyBaseLogger } from "fastify";

import { lastReadOf } from "../conversations/service.js";
import type { Db } from "../db.js";
import type { Email, EmailSender } from "../email/email.js";
import type { Prisma } from "../generated/prisma/client.js";
import {
  descriptionApprovedEmail,
  descriptionRejectedEmail,
  photoApprovedEmail,
  photoRejectedEmail,
} from "../moderation/emails.js";
import {
  gameCancelledEmail,
  gameReminderEmail,
  invitationAcceptedEmail,
  invitationReceivedEmail,
  newMessageEmail,
  reportResolvedEmail,
  slotText,
} from "./emails.js";
import { SETTING_OF } from "./service.js";

const BATCH = 50;
const MAX_ATTEMPTS = 5;
const RETRY_MS = 5 * 60 * 1000;

const withSubject = {
  recipient: true,
  actor: true,
  invitation: { include: { club: true } },
  report: true,
  conversation: true,
  description: true,
  photo: true,
} satisfies Prisma.NotificationInclude;

type Due = Prisma.NotificationGetPayload<{ include: typeof withSubject }>;

// A job re-reads the state: the email is dropped when it no longer says anything true or wanted.
const emailFor = async (db: Db, due: Due, webUrl: string, now: Date): Promise<Email | null> => {
  const { recipient, actor, invitation, report, conversation, description, photo, event } = due;
  const setting = SETTING_OF[event];
  if (
    recipient.deletedAt ||
    recipient.suspendedAt ||
    (setting && recipient.disabledNotificationTypes.includes(setting))
  ) {
    return null;
  }
  if (event === "REPORT_RESOLVED") {
    return report ? reportResolvedEmail(recipient.email, report.reporterMessage) : null;
  }
  // D-105: only while the decision still stands; a newer version deletes the notification.
  if (event === "DESCRIPTION_REJECTED") {
    return description?.status === "REJECTED"
      ? descriptionRejectedEmail(
          recipient.email,
          { category: description.rejectedCategory, message: description.rejectionMessage },
          webUrl,
        )
      : null;
  }
  if (event === "DESCRIPTION_APPROVED") {
    return description?.status === "APPROVED" ? descriptionApprovedEmail(recipient.email) : null;
  }
  if (event === "PHOTO_REJECTED") {
    return photo?.status === "REJECTED"
      ? photoRejectedEmail(
          recipient.email,
          { category: photo.rejectedCategory, message: photo.rejectionMessage },
          webUrl,
        )
      : null;
  }
  if (event === "PHOTO_APPROVED") {
    return photo?.status === "APPROVED" ? photoApprovedEmail(recipient.email) : null;
  }
  if (!actor) {
    return null;
  }
  if (event === "NEW_MESSAGE") {
    if (!conversation) {
      return null;
    }
    const unread = await db.message.findFirst({
      where: {
        conversationId: conversation.id,
        authorId: actor.id,
        body: { not: null },
        createdAt: { gt: lastReadOf(conversation, recipient.id) ?? new Date(0) },
      },
      orderBy: { createdAt: "desc" },
    });
    return unread?.body ? newMessageEmail(recipient.email, actor, unread.body, webUrl) : null;
  }
  if (!invitation) {
    return null;
  }
  const game = {
    playerName: actor.displayName,
    slot: slotText(invitation.slotStart, invitation.slotEnd),
    clubName: invitation.club.name,
  };
  const isAhead = invitation.slotStart > now;
  if (event === "INVITATION_RECEIVED") {
    return invitation.status === "PENDING" && isAhead
      ? invitationReceivedEmail(recipient.email, game, webUrl)
      : null;
  }
  if (event === "INVITATION_ACCEPTED") {
    return invitation.status === "ACCEPTED" && isAhead
      ? invitationAcceptedEmail(recipient.email, game, webUrl)
      : null;
  }
  if (event === "GAME_REMINDER") {
    return invitation.status === "ACCEPTED" && isAhead
      ? gameReminderEmail(recipient.email, game, webUrl)
      : null;
  }
  return event === "GAME_CANCELLED" ? gameCancelledEmail(recipient.email, game, webUrl) : null;
};

// D-044: sends what is due; a failure waits longer each time and gives up after five tries.
export const deliverNotifications = async (
  db: Db,
  email: EmailSender,
  webUrl: string,
  log: Pick<FastifyBaseLogger, "error">,
  now = new Date(),
) => {
  const dueNow = await db.notification.findMany({
    where: { emailDueAt: { lte: now } },
    orderBy: { emailDueAt: "asc" },
    take: BATCH,
    include: withSubject,
  });
  let sent = 0;
  for (const due of dueNow) {
    const message = await emailFor(db, due, webUrl, now);
    if (!message) {
      await db.notification.update({ where: { id: due.id }, data: { emailDueAt: null } });
      continue;
    }
    try {
      await email.send(message);
      await db.notification.update({
        where: { id: due.id },
        data: { emailDueAt: null, emailSentAt: now },
      });
      sent += 1;
    } catch (error) {
      const attempts = due.emailAttempts + 1;
      // SR-DATA-02: the id only, never the address or the text.
      log.error({ notificationId: due.id, attempts, error }, "notification email failed");
      await db.notification.update({
        where: { id: due.id },
        data: {
          emailAttempts: attempts,
          emailDueAt:
            attempts >= MAX_ATTEMPTS ? null : new Date(now.getTime() + RETRY_MS * 2 ** attempts),
        },
      });
    }
  }
  return sent;
};
