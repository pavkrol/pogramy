-- CreateEnum
CREATE TYPE "Locale" AS ENUM ('PL', 'EN');

-- AlterTable
ALTER TABLE "players" ADD COLUMN "locale" "Locale";
