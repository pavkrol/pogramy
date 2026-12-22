-- AlterEnum
ALTER TYPE "NotificationEvent" ADD VALUE 'PHOTO_APPROVED';

-- AlterTable
ALTER TABLE "profile_photos" ADD COLUMN     "check_attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "check_categories" "ContentCategory"[],
ADD COLUMN     "check_decision" "ContentCheckDecision",
ADD COLUMN     "check_due_at" TIMESTAMPTZ(3),
ADD COLUMN     "check_reason" TEXT,
ADD COLUMN     "decided_at" TIMESTAMPTZ(3),
ADD COLUMN     "rejected_category" "ContentCategory",
ADD COLUMN     "rejection_message" TEXT,
ADD COLUMN     "review_requested_at" TIMESTAMPTZ(3);

-- CreateIndex
CREATE INDEX "profile_photos_check_due_at_idx" ON "profile_photos"("check_due_at");



-- ─── Hand-written: D-105 ──────────────────────────────────────────────────────
-- The admin's message: only for OTHER, 1–300 characters.
ALTER TABLE "profile_photos" ADD CONSTRAINT "profile_photos_rejection_message_check" CHECK ("rejection_message" IS NULL OR ("rejected_category" = 'OTHER' AND char_length("rejection_message") BETWEEN 1 AND 300));
-- Photos the admin already decided keep that moment as their decision.
UPDATE "profile_photos" SET "decided_at" = "reviewed_at" WHERE "status" IN ('APPROVED', 'REJECTED');
