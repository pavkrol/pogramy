-- CreateEnum
CREATE TYPE "AdminActionType" AS ENUM ('REPORT_CONFIRMED', 'REPORT_REJECTED', 'REPORT_CONVERSATION_VIEWED', 'PLAYER_SUSPENDED', 'PLAYER_RESTORED', 'CLUB_CREATED', 'CLUB_UPDATED', 'CLUB_HIDDEN', 'CLUB_SHOWN', 'ADMIN_GRANTED', 'ADMIN_REVOKED');

-- AlterEnum
ALTER TYPE "ReportStatus" RENAME VALUE 'RESOLVED' TO 'CONFIRMED';

-- AlterTable
ALTER TABLE "players" ADD COLUMN     "suspension_details" TEXT,
ADD COLUMN     "suspension_reason" "ReportCategory";

-- AlterTable
ALTER TABLE "reports" ADD COLUMN     "admin_note" TEXT,
ADD COLUMN     "admins_notified_at" TIMESTAMPTZ(3),
ADD COLUMN     "reporter_message" TEXT,
ADD COLUMN     "resolved_by_id" UUID;

-- CreateTable
CREATE TABLE "admin_actions" (
    "id" UUID NOT NULL,
    "admin_id" UUID NOT NULL,
    "action" "AdminActionType" NOT NULL,
    "target_player_id" UUID,
    "target_report_id" UUID,
    "target_club_id" UUID,
    "details" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_actions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "admin_actions_created_at_idx" ON "admin_actions"("created_at");

-- CreateIndex
CREATE INDEX "admin_actions_admin_id_created_at_idx" ON "admin_actions"("admin_id", "created_at");

-- CreateIndex
CREATE INDEX "admin_actions_target_player_id_created_at_idx" ON "admin_actions"("target_player_id", "created_at");

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_resolved_by_id_fkey" FOREIGN KEY ("resolved_by_id") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_actions" ADD CONSTRAINT "admin_actions_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_actions" ADD CONSTRAINT "admin_actions_target_player_id_fkey" FOREIGN KEY ("target_player_id") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_actions" ADD CONSTRAINT "admin_actions_target_report_id_fkey" FOREIGN KEY ("target_report_id") REFERENCES "reports"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_actions" ADD CONSTRAINT "admin_actions_target_club_id_fkey" FOREIGN KEY ("target_club_id") REFERENCES "clubs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- ─── Hand-written (listed at the bottom of schema.prisma) ─────────────────────

-- D-087: a suspension reason only on a suspended account; „Inne” needs details, at most 500 characters.
ALTER TABLE "players"
  ADD CONSTRAINT "players_suspension_check"
    CHECK (("suspension_reason" IS NULL OR "suspended_at" IS NOT NULL)
      AND ("suspension_details" IS NULL OR ("suspension_reason" IS NOT NULL AND char_length("suspension_details") <= 500))
      AND ("suspension_reason" IS DISTINCT FROM 'OTHER' OR btrim(coalesce("suspension_details", '')) <> ''));

-- D-087: a closed report has a decision with an admin note; both texts at most 1000 characters.
ALTER TABLE "reports"
  ADD CONSTRAINT "reports_decision_check"
    CHECK (("status" = 'OPEN') = ("resolved_at" IS NULL)
      AND ("status" = 'OPEN' OR btrim(coalesce("admin_note", '')) <> '')
      AND ("admin_note" IS NULL OR char_length("admin_note") <= 1000)
      AND ("reporter_message" IS NULL OR char_length("reporter_message") <= 1000));
