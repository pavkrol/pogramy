/*
  Warnings:

  - You are about to drop the column `cancellation_sticker` on the `invitations` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "invitations" DROP COLUMN "cancellation_sticker",
ADD COLUMN     "cancellation_message" TEXT;

-- DropEnum
DROP TYPE "CancellationSticker";

-- ─── Hand-written (listed at the bottom of schema.prisma) ─────────────────────

-- D-079: a message only on a cancellation by a party, at most 200 characters.
ALTER TABLE "invitations"
  ADD CONSTRAINT "invitations_cancellation_message_check"
    CHECK ("cancellation_message" IS NULL OR ("status" = 'CANCELLED' AND "reason" IN ('BY_INVITER', 'BY_INVITEE') AND char_length("cancellation_message") <= 200));
