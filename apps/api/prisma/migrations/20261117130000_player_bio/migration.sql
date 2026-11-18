-- AlterTable
ALTER TABLE "players" ADD COLUMN "bio" TEXT;

-- Hand-written: D-102, at most 200 characters.
ALTER TABLE "players" ADD CONSTRAINT "players_bio_length_check" CHECK (char_length("bio") <= 200);
