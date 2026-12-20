-- CreateEnum
CREATE TYPE "ContentCheckDecision" AS ENUM ('ALLOW', 'REJECT', 'REVIEW');

-- CreateEnum
CREATE TYPE "ContentCategory" AS ENUM ('VULGAR', 'SEXUAL', 'HATE', 'HARASSMENT', 'VIOLENCE', 'CONTACT', 'ADVERTISING', 'OTHER');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AdminActionType" ADD VALUE 'DESCRIPTION_APPROVED';
ALTER TYPE "AdminActionType" ADD VALUE 'DESCRIPTION_REJECTED';

-- CreateTable
CREATE TABLE "profile_descriptions" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "text" TEXT NOT NULL,
    "status" "ContentStatus" NOT NULL DEFAULT 'PENDING',
    "check_decision" "ContentCheckDecision",
    "check_categories" "ContentCategory"[],
    "check_reason" TEXT,
    "check_attempts" INTEGER NOT NULL DEFAULT 0,
    "check_due_at" TIMESTAMPTZ(3),
    "rejected_category" "ContentCategory",
    "review_requested_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decided_at" TIMESTAMPTZ(3),
    "reviewed_at" TIMESTAMPTZ(3),
    "reviewed_by_id" UUID,

    CONSTRAINT "profile_descriptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "profile_descriptions_player_id_created_at_idx" ON "profile_descriptions"("player_id", "created_at");

-- CreateIndex
CREATE INDEX "profile_descriptions_status_created_at_idx" ON "profile_descriptions"("status", "created_at");

-- CreateIndex
CREATE INDEX "profile_descriptions_check_due_at_idx" ON "profile_descriptions"("check_due_at");

-- CreateIndex
CREATE INDEX "profile_descriptions_decided_at_idx" ON "profile_descriptions"("decided_at");

-- AddForeignKey
ALTER TABLE "profile_descriptions" ADD CONSTRAINT "profile_descriptions_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_descriptions" ADD CONSTRAINT "profile_descriptions_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "players"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ─── Hand-written: D-102, D-105 ───────────────────────────────────────────────
ALTER TABLE "profile_descriptions" ADD CONSTRAINT "profile_descriptions_text_length_check" CHECK (char_length("text") BETWEEN 1 AND 200);
-- At most one description waiting for the model or the admin per player.
CREATE UNIQUE INDEX "profile_descriptions_one_waiting" ON "profile_descriptions"("player_id") WHERE "status" IN ('PENDING', 'IN_REVIEW');
