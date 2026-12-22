-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationEvent" ADD VALUE 'DESCRIPTION_REJECTED';
ALTER TYPE "NotificationEvent" ADD VALUE 'DESCRIPTION_APPROVED';
ALTER TYPE "NotificationEvent" ADD VALUE 'PHOTO_REJECTED';

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "description_id" UUID,
ADD COLUMN     "photo_id" UUID;

-- AlterTable
ALTER TABLE "profile_descriptions" ADD COLUMN     "rejection_message" TEXT;

-- CreateIndex
CREATE INDEX "notifications_description_id_idx" ON "notifications"("description_id");

-- CreateIndex
CREATE INDEX "notifications_photo_id_idx" ON "notifications"("photo_id");

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_description_id_fkey" FOREIGN KEY ("description_id") REFERENCES "profile_descriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_photo_id_fkey" FOREIGN KEY ("photo_id") REFERENCES "profile_photos"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ─── Hand-written: D-105 ──────────────────────────────────────────────────────
-- The admin's message: only for OTHER, 1–300 characters.
ALTER TABLE "profile_descriptions" ADD CONSTRAINT "profile_descriptions_rejection_message_check" CHECK ("rejection_message" IS NULL OR ("rejected_category" = 'OTHER' AND char_length("rejection_message") BETWEEN 1 AND 300));
