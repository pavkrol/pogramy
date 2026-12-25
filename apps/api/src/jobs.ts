import { DAY_FIRST_MINUTE, DAY_LAST_MINUTE, WINDOW_STEP_MINUTES } from "@pogramy/validation";
import type { FastifyBaseLogger } from "fastify";
import { PgBoss } from "pg-boss";

import { notifyAdminsOfReports } from "./admin/digest.js";
import { deleteOldActions } from "./admin/log.js";
import { deleteOldRateLimits } from "./auth/retention.js";
import { deleteInactiveConversations } from "./conversations/service.js";
import type { Db } from "./db.js";
import { DEMO_ACCOUNT_EMAIL } from "./demo/constants.js";
import { deleteOldDemoEvents } from "./demo/events.js";
import { resetDemoWorld } from "./demo/world.js";
import type { EmailSender } from "./email/email.js";
import { expireInvitations } from "./invitations/service.js";
import type { ContentChecker } from "./moderation/checker.js";
import { checkDescriptions, deleteOldDescriptions } from "./moderation/descriptions.js";
import { checkPhotos, deleteOldRejectedPhotoFiles } from "./moderation/photos.js";
import { deliverNotifications } from "./notifications/delivery.js";
import { deleteOldNotifications, remindOfGames } from "./notifications/service.js";
import { retryPhotoFileRemovals } from "./photos/service.js";
import { expireRatings, requestRatings } from "./ratings/service.js";
import type { Storage } from "./storage/storage.js";

export const EXPIRE_INVITATIONS = "expire-invitations";
export const DELETE_INACTIVE_CONVERSATIONS = "delete-inactive-conversations";
export const DELETE_OLD_ADMIN_ACTIONS = "delete-old-admin-actions";
export const NOTIFY_ADMINS_OF_REPORTS = "notify-admins-of-reports";
export const REQUEST_RATINGS = "request-ratings";
export const REMIND_OF_GAMES = "remind-of-games";
export const DELIVER_NOTIFICATIONS = "deliver-notifications";
export const DELETE_OLD_NOTIFICATIONS = "delete-old-notifications";
export const DELETE_OLD_RATE_LIMITS = "delete-old-rate-limits";
export const DELETE_OLD_DEMO_EVENTS = "delete-old-demo-events";
export const RESET_DEMO_WORLD = "reset-demo-world";
export const CHECK_DESCRIPTIONS = "check-descriptions";
export const DELETE_OLD_DESCRIPTIONS = "delete-old-descriptions";
export const CHECK_PHOTOS = "check-photos";
export const DELETE_OLD_PHOTO_FILES = "delete-old-photo-files";
export const RETRY_PHOTO_FILE_REMOVALS = "retry-photo-file-removals";
// D-087: at most one email an hour about new reports.
export const HOURLY_CRON = "0 * * * *";
export const EVERY_MINUTE_CRON = "* * * * *";
// D-081: daily, at night (Warsaw).
export const RETENTION_CRON = "0 4 * * *";
// D-106: the demo world starts every day afresh at midnight (Warsaw).
export const MIDNIGHT_CRON = "0 0 * * *";

const stepMinutes = Array.from(
  { length: 60 / WINDOW_STEP_MINUTES },
  (_, index) => index * WINDOW_STEP_MINUTES,
);

// D-080: slots start only on the step, from the first to the last hour of the day (Warsaw).
export const SLOT_STARTS_CRON = `${stepMinutes.join(",")} ${DAY_FIRST_MINUTE / 60}-${DAY_LAST_MINUTE / 60 - 1} * * *`;

// SYS-03, D-033: slots end on the step at any hour, also at midnight.
export const SLOT_ENDS_CRON = `${stepMinutes.join(",")} * * * *`;

// D-080: background jobs run in the API process; pg-boss keeps its own schema in the same database.
export const startJobs = async (
  databaseUrl: string,
  db: Db,
  log: FastifyBaseLogger,
  email: EmailSender,
  webUrl: string,
  demoPassword: string | undefined,
  storage: Storage,
  checker: ContentChecker | null,
) => {
  const boss = new PgBoss({ connectionString: databaseUrl, max: 2 });
  boss.on("error", (error) => log.error(error, "background jobs failed"));
  await boss.start();

  await boss.createQueue(EXPIRE_INVITATIONS);
  await boss.schedule(EXPIRE_INVITATIONS, SLOT_STARTS_CRON, null, {
    tz: "Europe/Warsaw",
    missed: "once",
  });
  await boss.work(EXPIRE_INVITATIONS, { pollingIntervalSeconds: 30 }, async () => {
    const count = await expireInvitations(db);
    log.info({ count }, "invitations expired");
  });

  await boss.createQueue(DELETE_INACTIVE_CONVERSATIONS);
  await boss.schedule(DELETE_INACTIVE_CONVERSATIONS, RETENTION_CRON, null, {
    tz: "Europe/Warsaw",
    missed: "once",
  });
  await boss.work(DELETE_INACTIVE_CONVERSATIONS, { pollingIntervalSeconds: 30 }, async () => {
    const count = await deleteInactiveConversations(db);
    log.info({ count }, "inactive conversations deleted");
  });

  await boss.createQueue(DELETE_OLD_ADMIN_ACTIONS);
  await boss.schedule(DELETE_OLD_ADMIN_ACTIONS, RETENTION_CRON, null, {
    tz: "Europe/Warsaw",
    missed: "once",
  });
  await boss.work(DELETE_OLD_ADMIN_ACTIONS, { pollingIntervalSeconds: 30 }, async () => {
    const count = await deleteOldActions(db);
    log.info({ count }, "old admin actions deleted");
  });

  await boss.createQueue(NOTIFY_ADMINS_OF_REPORTS);
  await boss.schedule(NOTIFY_ADMINS_OF_REPORTS, HOURLY_CRON, null, {
    tz: "Europe/Warsaw",
    missed: "once",
  });
  await boss.work(NOTIFY_ADMINS_OF_REPORTS, { pollingIntervalSeconds: 30 }, async () => {
    const count = await notifyAdminsOfReports(db, email, webUrl);
    log.info({ count }, "admins notified of new reports");
  });

  await boss.createQueue(REQUEST_RATINGS);
  await boss.schedule(REQUEST_RATINGS, SLOT_ENDS_CRON, null, {
    tz: "Europe/Warsaw",
    missed: "once",
  });
  await boss.work(REQUEST_RATINGS, { pollingIntervalSeconds: 30 }, async () => {
    const requested = await requestRatings(db);
    const expired = await expireRatings(db);
    log.info({ requested, expired }, "ratings requested and expired");
  });

  // SYS-02: slots start on the same step, so the reminder goes out two hours ahead to the minute.
  await boss.createQueue(REMIND_OF_GAMES);
  await boss.schedule(REMIND_OF_GAMES, SLOT_ENDS_CRON, null, { tz: "Europe/Warsaw" });
  await boss.work(REMIND_OF_GAMES, { pollingIntervalSeconds: 30 }, async () => {
    const count = await remindOfGames(db);
    log.info({ count }, "game reminders written");
  });

  // D-044: the outbox worker; every minute is often enough for email.
  await boss.createQueue(DELIVER_NOTIFICATIONS);
  await boss.schedule(DELIVER_NOTIFICATIONS, EVERY_MINUTE_CRON, null, { tz: "Europe/Warsaw" });
  await boss.work(DELIVER_NOTIFICATIONS, { pollingIntervalSeconds: 10 }, async () => {
    const sent = await deliverNotifications(db, email, webUrl, log);
    if (sent > 0) {
      log.info({ sent }, "notification emails sent");
    }
  });

  await boss.createQueue(DELETE_OLD_NOTIFICATIONS);
  await boss.schedule(DELETE_OLD_NOTIFICATIONS, RETENTION_CRON, null, {
    tz: "Europe/Warsaw",
    missed: "once",
  });
  await boss.work(DELETE_OLD_NOTIFICATIONS, { pollingIntervalSeconds: 30 }, async () => {
    const count = await deleteOldNotifications(db);
    log.info({ count }, "old notifications deleted");
  });

  await boss.createQueue(DELETE_OLD_RATE_LIMITS);
  await boss.schedule(DELETE_OLD_RATE_LIMITS, RETENTION_CRON, null, {
    tz: "Europe/Warsaw",
    missed: "once",
  });
  await boss.work(DELETE_OLD_RATE_LIMITS, { pollingIntervalSeconds: 30 }, async () => {
    const count = await deleteOldRateLimits(db);
    log.info({ count }, "old rate limit counters deleted");
  });

  await boss.createQueue(DELETE_OLD_DEMO_EVENTS);
  await boss.schedule(DELETE_OLD_DEMO_EVENTS, RETENTION_CRON, null, {
    tz: "Europe/Warsaw",
    missed: "once",
  });
  await boss.work(DELETE_OLD_DEMO_EVENTS, { pollingIntervalSeconds: 30 }, async () => {
    const count = await deleteOldDemoEvents(db);
    log.info({ count }, "old demo events deleted");
  });

  // SYS-05, D-105: like the outbox, rows carry their own attempts and next check time.
  await boss.createQueue(CHECK_DESCRIPTIONS);
  await boss.schedule(CHECK_DESCRIPTIONS, EVERY_MINUTE_CRON, null, { tz: "Europe/Warsaw" });
  await boss.work(CHECK_DESCRIPTIONS, { pollingIntervalSeconds: 10 }, async () => {
    const count = await checkDescriptions(db, checker, log);
    if (count > 0) {
      log.info({ count }, "descriptions checked");
    }
  });

  await boss.createQueue(DELETE_OLD_DESCRIPTIONS);
  await boss.schedule(DELETE_OLD_DESCRIPTIONS, RETENTION_CRON, null, {
    tz: "Europe/Warsaw",
    missed: "once",
  });
  await boss.work(DELETE_OLD_DESCRIPTIONS, { pollingIntervalSeconds: 30 }, async () => {
    const count = await deleteOldDescriptions(db);
    log.info({ count }, "old description decisions deleted");
  });

  await boss.createQueue(CHECK_PHOTOS);
  await boss.schedule(CHECK_PHOTOS, EVERY_MINUTE_CRON, null, { tz: "Europe/Warsaw" });
  await boss.work(CHECK_PHOTOS, { pollingIntervalSeconds: 10 }, async () => {
    const count = await checkPhotos(db, storage, checker, log);
    if (count > 0) {
      log.info({ count }, "photos checked");
    }
  });

  await boss.createQueue(DELETE_OLD_PHOTO_FILES);
  await boss.schedule(DELETE_OLD_PHOTO_FILES, RETENTION_CRON, null, {
    tz: "Europe/Warsaw",
    missed: "once",
  });
  await boss.work(DELETE_OLD_PHOTO_FILES, { pollingIntervalSeconds: 30 }, async () => {
    const count = await deleteOldRejectedPhotoFiles(db, storage);
    log.info({ count }, "files of old rejected photos deleted");
  });

  // D-117: the files the API could not delete at once, e.g. when R2 was down.
  await boss.createQueue(RETRY_PHOTO_FILE_REMOVALS);
  await boss.schedule(RETRY_PHOTO_FILE_REMOVALS, HOURLY_CRON, null, {
    tz: "Europe/Warsaw",
    missed: "once",
  });
  await boss.work(RETRY_PHOTO_FILE_REMOVALS, { pollingIntervalSeconds: 30 }, async () => {
    const { removed, failed } = await retryPhotoFileRemovals(db, storage);
    if (failed > 0) {
      log.warn({ removed, failed }, "photo files still not deleted");
    } else if (removed > 0) {
      log.info({ removed }, "photo files deleted on a retry");
    }
  });

  if (demoPassword) {
    await boss.createQueue(RESET_DEMO_WORLD);
    await boss.schedule(RESET_DEMO_WORLD, MIDNIGHT_CRON, null, {
      tz: "Europe/Warsaw",
      missed: "once",
    });
    await boss.work(RESET_DEMO_WORLD, { pollingIntervalSeconds: 30 }, async () => {
      await resetDemoWorld(db, storage, demoPassword);
      log.info("demo world reset");
    });
    const demoAccount = await db.player.findUnique({ where: { email: DEMO_ACCOUNT_EMAIL } });
    if (!demoAccount) {
      await boss.send(RESET_DEMO_WORLD, null);
    }
  }

  return () => boss.stop({ graceful: true });
};
