-- ─── Hand-written: D-105 ──────────────────────────────────────────────────────
-- Photos waiting for the admin move to IN_REVIEW; PENDING now means waiting for the model.
UPDATE "profile_photos" SET "status" = 'IN_REVIEW' WHERE "status" = 'PENDING';

-- At most one waiting photo per player, for the model or the admin.
DROP INDEX "profile_photos_one_pending";
CREATE UNIQUE INDEX "profile_photos_one_waiting" ON "profile_photos"("player_id") WHERE "status" IN ('PENDING', 'IN_REVIEW');
