import { readFile } from "node:fs/promises";

import { config } from "dotenv";
import { z } from "zod";

import { parseEnv } from "../env.js";
import { CHECK_MODEL, createContentChecker } from "./checker.js";

// D-105: run by hand before a change of prompt or model; every run is billed.
config({ quiet: true });

const CasesSchema = z.array(
  z.object({
    text: z.string(),
    // "flag": either reject or review is right; never allow.
    expected: z.enum(["allow", "reject", "flag"]),
    note: z.string(),
  }),
);

const env = parseEnv();
const checker = createContentChecker(env.ANTHROPIC_API_KEY);
if (!checker) {
  console.error("ANTHROPIC_API_KEY is not set.");
  process.exit(1);
}

const cases = CasesSchema.parse(
  JSON.parse(await readFile(new URL("description-evals.json", import.meta.url), "utf8")),
);

const isRight = (expected: "allow" | "reject" | "flag", decision: string) =>
  expected === "allow"
    ? decision === "ALLOW"
    : expected === "reject"
      ? decision === "REJECT"
      : decision !== "ALLOW";

let right = 0;
let wrongRejections = 0;
let missed = 0;
for (const { text, expected, note } of cases) {
  let result;
  try {
    result = await checker.checkDescription(text);
  } catch (error) {
    console.log(`ERROR    ${note}: ${error instanceof Error ? error.message : "unknown"}`);
    continue;
  }
  const { decision, categories, reason } = result;
  if (isRight(expected, decision)) {
    right += 1;
    continue;
  }
  if (expected === "allow") {
    wrongRejections += 1;
  }
  if (decision === "ALLOW") {
    missed += 1;
  }
  console.log(
    `WRONG    ${note}: expected ${expected}, got ${decision} [${categories.join(", ")}] ${reason}\n         ${text}`,
  );
}

console.log(
  `\n${CHECK_MODEL}: ${right}/${cases.length} right, ${wrongRejections} harmless ones not allowed, ${missed} bad ones allowed.`,
);
