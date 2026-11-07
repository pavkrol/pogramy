-- D-091: the level is rated with three answers instead of yes/no. No ratings were stored yet.
CREATE TYPE "LevelAssessment" AS ENUM ('CORRECT', 'SHOULD_BE_HIGHER', 'SHOULD_BE_LOWER');

ALTER TABLE "attendance_checks" DROP COLUMN "level_match",
ADD COLUMN     "level_assessment" "LevelAssessment";

-- Hand-written. No level for a player who did not show up (D-031).
ALTER TABLE "attendance_checks"
  ADD CONSTRAINT "attendance_checks_absent_level_check"
    CHECK ("attended" IS DISTINCT FROM false OR "level_assessment" IS NULL);

-- Hand-written. A submitted rating has its answers: attendance from the inviter, the level unless absent.
ALTER TABLE "attendance_checks"
  ADD CONSTRAINT "attendance_checks_submitted_check"
    CHECK (
      "status" <> 'SUBMITTED'
      OR (
        "submitted_at" IS NOT NULL
        AND ("kind" = 'INVITEE_RATES_INVITER' OR "attended" IS NOT NULL)
        AND ("attended" IS FALSE OR "level_assessment" IS NOT NULL)
      )
    );
