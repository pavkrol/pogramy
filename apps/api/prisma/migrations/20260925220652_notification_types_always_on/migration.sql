-- Hand-written: rating requests and "marked as absent" cannot be turned off (D-053).
ALTER TABLE "players"
  ADD CONSTRAINT "players_disabled_notification_types_check"
    CHECK (NOT ("disabled_notification_types" && ARRAY['RATING_REQUEST', 'MARKED_ABSENT']::"NotificationType"[]));
