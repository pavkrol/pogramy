/*
  Warnings:

  - You are about to drop the column `invitation_id` on the `messages` table. All the data in the column will be lost.
  - You are about to drop the column `invitation_id` on the `reports` table. All the data in the column will be lost.
  - You are about to drop the column `thread_snapshot` on the `reports` table. All the data in the column will be lost.
  - Added the required column `conversation_id` to the `messages` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "messages" DROP CONSTRAINT "messages_invitation_id_fkey";

-- DropForeignKey
ALTER TABLE "reports" DROP CONSTRAINT "reports_invitation_id_fkey";

-- DropIndex
DROP INDEX "messages_invitation_id_created_at_idx";

-- AlterTable
ALTER TABLE "messages" DROP COLUMN "invitation_id",
ADD COLUMN     "conversation_id" UUID NOT NULL,
ALTER COLUMN "body" DROP NOT NULL;

-- AlterTable
ALTER TABLE "reports" DROP COLUMN "invitation_id",
DROP COLUMN "thread_snapshot",
ADD COLUMN     "conversation_id" UUID,
ADD COLUMN     "conversation_snapshot" JSONB;

-- CreateTable
CREATE TABLE "conversations" (
    "id" UUID NOT NULL,
    "player_low_id" UUID NOT NULL,
    "player_high_id" UUID NOT NULL,
    "low_last_read_at" TIMESTAMPTZ(3),
    "high_last_read_at" TIMESTAMPTZ(3),
    "last_activity_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "conversations_player_high_id_last_activity_at_idx" ON "conversations"("player_high_id", "last_activity_at");

-- CreateIndex
CREATE INDEX "conversations_last_activity_at_idx" ON "conversations"("last_activity_at");

-- CreateIndex
CREATE UNIQUE INDEX "conversations_player_low_id_player_high_id_key" ON "conversations"("player_low_id", "player_high_id");

-- CreateIndex
CREATE INDEX "invitations_inviter_id_invitee_id_created_at_idx" ON "invitations"("inviter_id", "invitee_id", "created_at");

-- CreateIndex
CREATE INDEX "messages_conversation_id_created_at_id_idx" ON "messages"("conversation_id", "created_at", "id");

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_player_low_id_fkey" FOREIGN KEY ("player_low_id") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_player_high_id_fkey" FOREIGN KEY ("player_high_id") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ─── Hand-written (listed at the bottom of schema.prisma) ─────────────────────

-- D-081: one row per pair, the smaller id first; a message is at most 1000 characters.
ALTER TABLE "conversations"
  ADD CONSTRAINT "conversations_pair_order_check" CHECK ("player_low_id" < "player_high_id");

ALTER TABLE "messages"
  ADD CONSTRAINT "messages_body_length_check" CHECK ("body" IS NULL OR char_length("body") BETWEEN 1 AND 1000);
