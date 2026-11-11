-- D-093: activities replace the tournament experience; level ratings remember the rated player's level.
CREATE TYPE "Activity" AS ENUM ('MATCH', 'TRAINING', 'TOURNAMENT');

ALTER TYPE "AdminActionType" ADD VALUE 'PLAYER_DELETED';

ALTER TABLE "attendance_checks" ADD COLUMN     "rated_level" "PlayerLevel";

ALTER TABLE "players" DROP COLUMN "tournament_experience",
ADD COLUMN     "activities" "Activity"[] DEFAULT ARRAY[]::"Activity"[];

DROP TYPE "TournamentExperience";

-- Hand-written. Ratings given before this change count for the rated player's current level.
UPDATE "attendance_checks" c
SET "rated_level" = p."level"
FROM "invitations" i, "players" p
WHERE i."id" = c."invitation_id"
  AND p."id" = CASE WHEN c."kind" = 'INVITER_RATES_INVITEE' THEN i."invitee_id" ELSE i."inviter_id" END
  AND c."level_assessment" IS NOT NULL;
