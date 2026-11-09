-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AdminActionType" ADD VALUE 'NO_SHOW_DISPUTES_BLOCKED';
ALTER TYPE "AdminActionType" ADD VALUE 'NO_SHOW_DISPUTES_UNBLOCKED';

-- AlterTable
ALTER TABLE "attendance_checks" ADD COLUMN     "absence_closed_at" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "players" ADD COLUMN     "no_show_disputes_blocked_at" TIMESTAMPTZ(3);

-- Hand-written. A no-show dispute names the rating and says what happened (D-092).
ALTER TABLE "reports"
  ADD CONSTRAINT "reports_no_show_dispute_check"
    CHECK ("type" <> 'NO_SHOW_DISPUTE' OR ("attendance_check_id" IS NOT NULL AND "body" IS NOT NULL));

-- Hand-written. One dispute per rating (D-092).
CREATE UNIQUE INDEX "reports_no_show_dispute_key"
  ON "reports" ("attendance_check_id") WHERE "type" = 'NO_SHOW_DISPUTE';
