/*
  Warnings:

  - The `category` column on the `reports` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "ReportCategory" AS ENUM ('HARASSMENT', 'SPAM', 'FAKE_ACCOUNT', 'OTHER');

-- AlterTable
ALTER TABLE "invitations" ADD COLUMN     "blocked_by_id" UUID;

-- AlterTable
ALTER TABLE "reports" DROP COLUMN "category",
ADD COLUMN     "category" "ReportCategory";

-- CreateIndex
CREATE INDEX "reports_reporter_id_created_at_idx" ON "reports"("reporter_id", "created_at");

-- AddForeignKey
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_blocked_by_id_fkey" FOREIGN KEY ("blocked_by_id") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ─── Hand-written (listed at the bottom of schema.prisma) ─────────────────────

-- D-046: who blocked, only on an invitation a block cancelled, and always one of its two players.
ALTER TABLE "invitations"
  ADD CONSTRAINT "invitations_blocked_by_check"
    CHECK (("reason" IS NOT DISTINCT FROM 'BLOCKED') = ("blocked_by_id" IS NOT NULL)
      AND ("blocked_by_id" IS NULL OR ("status" = 'CANCELLED' AND "blocked_by_id" IN ("inviter_id", "invitee_id"))));

-- D-086: a category on every player report, a description for „Inne”, at most 500 characters.
ALTER TABLE "reports"
  ADD CONSTRAINT "reports_category_check" CHECK (("type" = 'ABUSE') = ("category" IS NOT NULL)),
  ADD CONSTRAINT "reports_body_check"
    CHECK (("body" IS NULL OR char_length("body") <= 500)
      AND ("category" IS DISTINCT FROM 'OTHER' OR ("body" IS NOT NULL AND btrim("body") <> '')));
