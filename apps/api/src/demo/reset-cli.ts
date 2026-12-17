import { config } from "dotenv";

import { createDb } from "../db.js";
import { parseEnv } from "../env.js";
import { createStorage } from "../storage/storage.js";
import { resetDemoWorld } from "./world.js";

config({ quiet: true });

const env = parseEnv();
if (!env.DEMO_PASSWORD) {
  console.error("DEMO_PASSWORD is not set; the demo account is off.");
  process.exit(1);
}
const db = createDb(env.DATABASE_URL);
await resetDemoWorld(db, createStorage(env), env.DEMO_PASSWORD);
await db.$disconnect();
console.log("Demo world reset.");
