-- D-105: one status for profile photos and descriptions; IN_REVIEW waits for the admin.
ALTER TYPE "PhotoStatus" RENAME TO "ContentStatus";
ALTER TYPE "ContentStatus" ADD VALUE 'IN_REVIEW' BEFORE 'APPROVED';
