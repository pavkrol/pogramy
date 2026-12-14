import { config } from "dotenv";

import { buildApp } from "./app.js";
import { createDb } from "./db.js";
import { createEmailSender } from "./email/email.js";
import { parseEnv } from "./env.js";
import { startJobs } from "./jobs.js";

config({ quiet: true });

const env = parseEnv();
const db = createDb(env.DATABASE_URL);
const app = await buildApp(env, db);
const stopJobs = await startJobs(
  env.DATABASE_URL,
  db,
  app.log,
  createEmailSender(env, app.log),
  env.WEB_URL,
  env.DEMO_PASSWORD,
);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    app.log.info({ signal }, "shutting down");
    stopJobs()
      .then(() => app.close())
      .then(
        () => process.exit(0),
        (error: unknown) => {
          app.log.error(error, "shutdown failed");
          process.exit(1);
        },
      );
  });
}

await app.listen({ host: env.HOST, port: env.PORT });
