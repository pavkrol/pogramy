-- DropForeignKey
ALTER TABLE "referrals" DROP CONSTRAINT "referrals_redeemed_by_id_fkey";

-- AlterTable
ALTER TABLE "referrals" DROP COLUMN "expires_at",
DROP COLUMN "redeemed_by_id",
DROP COLUMN "used_at";

-- Hand-written: D-103, one link in use per player.
CREATE UNIQUE INDEX "referrals_one_active_per_creator_key" ON "referrals"("creator_id") WHERE "revoked_at" IS NULL;
