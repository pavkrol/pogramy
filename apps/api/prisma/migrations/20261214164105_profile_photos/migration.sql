-- CreateEnum
CREATE TYPE "PhotoStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AdminActionType" ADD VALUE 'PHOTO_APPROVED';
ALTER TYPE "AdminActionType" ADD VALUE 'PHOTO_REJECTED';

-- CreateTable
CREATE TABLE "profile_photos" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "key" TEXT,
    "status" "PhotoStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMPTZ(3),
    "reviewed_by_id" UUID,

    CONSTRAINT "profile_photos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "profile_photos_player_id_idx" ON "profile_photos"("player_id");

-- CreateIndex
CREATE INDEX "profile_photos_status_created_at_idx" ON "profile_photos"("status", "created_at");

-- AddForeignKey
ALTER TABLE "profile_photos" ADD CONSTRAINT "profile_photos_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_photos" ADD CONSTRAINT "profile_photos_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "players"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ─── Hand-written (listed at the bottom of schema.prisma) ─────────────────────
-- D-108: at most one photo waiting for the admin and one approved photo per player.
CREATE UNIQUE INDEX "profile_photos_one_pending" ON "profile_photos"("player_id") WHERE "status" = 'PENDING';
CREATE UNIQUE INDEX "profile_photos_one_approved" ON "profile_photos"("player_id") WHERE "status" = 'APPROVED';
