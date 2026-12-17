-- Hand-written: sessions no longer keep the IP address and user agent (SR-DATA-13).
UPDATE "sessions" SET "ip_address" = NULL, "user_agent" = NULL;
