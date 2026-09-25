-- Hand-written: constraints that schema.prisma cannot express (listed at the bottom of it).
-- Prisma does not manage these objects; keep this list in sync with that comment.

-- ─── CHECK ────────────────────────────────────────────────────────────────────

ALTER TABLE "recurring_windows"
  ADD CONSTRAINT "recurring_windows_weekday_check" CHECK ("weekday" BETWEEN 1 AND 7),
  ADD CONSTRAINT "recurring_windows_minutes_check"
    CHECK (0 <= "start_minute" AND "start_minute" < "end_minute" AND "end_minute" <= 1440);

ALTER TABLE "one_off_windows"
  ADD CONSTRAINT "one_off_windows_minutes_check"
    CHECK (0 <= "start_minute" AND "start_minute" < "end_minute" AND "end_minute" <= 1440);

ALTER TABLE "invitations"
  ADD CONSTRAINT "invitations_slot_check" CHECK ("slot_start" < "slot_end"),
  ADD CONSTRAINT "invitations_parties_check" CHECK ("inviter_id" <> "invitee_id");

-- The pair is stored once, ordered (D-012, D-038).
ALTER TABLE "friendships"
  ADD CONSTRAINT "friendships_order_check" CHECK ("player_a_id" < "player_b_id");

ALTER TABLE "friend_requests"
  ADD CONSTRAINT "friend_requests_players_check" CHECK ("sender_id" <> "receiver_id");

ALTER TABLE "follows"
  ADD CONSTRAINT "follows_players_check" CHECK ("follower_id" <> "followed_id");

ALTER TABLE "blocks"
  ADD CONSTRAINT "blocks_players_check" CHECK ("blocker_id" <> "blocked_id");

-- Only the inviter rates attendance (D-031).
ALTER TABLE "attendance_checks"
  ADD CONSTRAINT "attendance_checks_attended_check"
    CHECK ("attended" IS NULL OR "kind" = 'INVITER_RATES_INVITEE');

-- ─── PARTIAL UNIQUE ───────────────────────────────────────────────────────────

-- At most one pending friend request per pair, in either direction.
CREATE UNIQUE INDEX "friend_requests_pending_pair_key"
  ON "friend_requests" (LEAST("sender_id", "receiver_id"), GREATEST("sender_id", "receiver_id"))
  WHERE "status" = 'PENDING';

-- ─── EXCLUSION ────────────────────────────────────────────────────────────────

-- An invitee cannot have two accepted invitations for overlapping slots (D-027). The accept
-- transaction checks this too, but two concurrent accepts under READ COMMITTED would both pass
-- that check; the constraint makes the second one fail (map the error to SLOT_TAKEN).
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "invitations"
  ADD CONSTRAINT "invitations_invitee_accepted_overlap_excl"
    EXCLUDE USING gist ("invitee_id" WITH =, tstzrange("slot_start", "slot_end") WITH &&)
    WHERE ("status" = 'ACCEPTED');
