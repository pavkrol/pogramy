-- CreateEnum
CREATE TYPE "PlayerLevel" AS ENUM ('D', 'C3_C2', 'C1_B3', 'B2_B1', 'A');

-- CreateEnum
CREATE TYPE "TournamentExperience" AS ENUM ('NEVER', 'A_FEW_TIMES', 'REGULARLY');

-- AlterTable
ALTER TABLE "players" DROP COLUMN "experience",
DROP COLUMN "has_tournament_experience",
ADD COLUMN     "level" "PlayerLevel",
ADD COLUMN     "playing_since" DATE,
ADD COLUMN     "tournament_experience" "TournamentExperience";

-- DropEnum
DROP TYPE "ExperienceRange";


-- Hand-written: a month is stored as its first day (D-065).
ALTER TABLE "players"
  ADD CONSTRAINT "players_playing_since_check" CHECK (EXTRACT(DAY FROM "playing_since") = 1);
