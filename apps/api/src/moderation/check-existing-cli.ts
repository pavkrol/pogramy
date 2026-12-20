import { config } from "dotenv";

import { createDb } from "../db.js";
import { parseEnv } from "../env.js";
import { createContentChecker } from "./checker.js";
import { checkExistingDescriptions } from "./descriptions.js";

config({ quiet: true });

const env = parseEnv();
const checker = createContentChecker(env.ANTHROPIC_API_KEY);
if (!checker) {
  console.error("ANTHROPIC_API_KEY is not set; the description check is off.");
  process.exit(1);
}
const db = createDb(env.DATABASE_URL);
const { checked, flagged, failed } = await checkExistingDescriptions(db, checker);
await db.$disconnect();
console.log(
  `Checked ${checked} descriptions: ${flagged} sent to the admin, ${failed} failed (run again).`,
);
