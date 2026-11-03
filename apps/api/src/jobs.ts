import { DAY_FIRST_MINUTE, DAY_LAST_MINUTE, WINDOW_STEP_MINUTES } from "@pogramy/validation";
import type { FastifyBaseLogger } from "fastify";
import { PgBoss } from "pg-boss";

import { deleteInactiveConversations } from "./conversations/service.js";
import type { Db } from "./db.js";
import { expireInvitations } from "./invitations/service.js";

export const EXPIRE_INVITATIONS = "expire-invitations";
export const DELETE_INACTIVE_CONVERSATIONS = "delete-inactive-conversations";
// D-081: daily, at night (Warsaw).
export const RETENTION_CRON = "0 4 * * *";

const stepMinutes = Array.from(
  { length: 60 / WINDOW_STEP_MINUTES },
  (_, index) => index * WINDOW_STEP_MINUTES,
);

// D-080: slots start only on the step, from the first to the last hour of the day (Warsaw).
export const SLOT_STARTS_CRON = `${stepMinutes.join(",")} ${DAY_FIRST_MINUTE / 60}-${DAY_LAST_MINUTE / 60 - 1} * * *`;

// D-080: background jobs run in the API process; pg-boss keeps its own schema in the same database.
export const startJobs = async (databaseUrl: string, db: Db, log: FastifyBaseLogger) => {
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

  return () => boss.stop({ graceful: true });
};
