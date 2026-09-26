import { config } from "dotenv";

import { buildApp } from "./app.js";
import { createDb } from "./db.js";
import { parseEnv } from "./env.js";

config({ quiet: true });

const env = parseEnv();
const app = await buildApp(env, createDb(env.DATABASE_URL));

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    app.log.info({ signal }, "shutting down");
    app.close().then(
      () => process.exit(0),
      (error: unknown) => {
        app.log.error(error, "shutdown failed");
        process.exit(1);
      },
    );
  });
}

await app.listen({ host: env.HOST, port: env.PORT });
