-- CreateEnum
CREATE TYPE "CancellationSticker" AS ENUM ('KNEE', 'THE_BOSS', 'RAIN_INDOORS');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('INVITATION_RECEIVED', 'INVITATION_ANSWERED', 'INVITATION_CANCELLED', 'INVITATION_RESCHEDULED', 'INVITATION_MESSAGE', 'GAME_REMINDER', 'RATING_REQUEST', 'MARKED_ABSENT', 'FRIEND_REQUEST_RECEIVED', 'FRIEND_REQUEST_ACCEPTED', 'FORGOTTEN_PARTNER');

-- AlterTable
ALTER TABLE "invitations" ADD COLUMN     "cancellation_sticker" "CancellationSticker";

-- AlterTable
ALTER TABLE "players" ADD COLUMN     "disabled_notification_types" "NotificationType"[] DEFAULT ARRAY[]::"NotificationType"[];

-- ─── Hand-written (listed at the bottom of schema.prisma) ─────────────────────

ALTER TABLE "invitations"
  ADD CONSTRAINT "invitations_cancellation_sticker_check"
    CHECK ("cancellation_sticker" IS NULL OR ("status" = 'CANCELLED' AND "reason" IN ('BY_INVITER', 'BY_INVITEE')));

ALTER TABLE "players" ALTER COLUMN "disabled_notification_types" SET NOT NULL;
