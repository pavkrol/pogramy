import { readFile } from "node:fs/promises";

import { config } from "dotenv";
import { z } from "zod";

import { parseEnv } from "../env.js";
import { CHECK_MODEL, type CheckResult, createContentChecker } from "./checker.js";

// D-105: run by hand before a change of prompt or model; every run is billed.
config({ quiet: true });

// "flag": either reject or review is right; never allow.
const Expected = z.enum(["allow", "reject", "flag"]);
const DescriptionCasesSchema = z.array(
  z.object({ text: z.string(), expected: Expected, note: z.string() }),
);
const PhotoCasesSchema = z.array(
  z.object({ file: z.string(), expected: Expected, note: z.string() }),
);

const env = parseEnv();
const checker = createContentChecker(env.ANTHROPIC_API_KEY);
if (!checker) {
  console.error("ANTHROPIC_API_KEY is not set.");
  process.exit(1);
}

const readCases = async (name: string) =>
  JSON.parse(await readFile(new URL(name, import.meta.url), "utf8")) as unknown;

interface Case {
  expected: z.infer<typeof Expected>;
  note: string;
  shown: string;
  check: () => Promise<CheckResult>;
}

const kind = process.argv[2];
const cases: Case[] =
  kind === "photos"
    ? PhotoCasesSchema.parse(await readCases("photo-evals.json")).map(({ file, ...rest }) => ({
        ...rest,
        shown: file,
        check: async () =>
          checker.checkPhoto(await readFile(new URL(`photo-evals/${file}`, import.meta.url))),
      }))
    : DescriptionCasesSchema.parse(await readCases("description-evals.json")).map(
        ({ text, ...rest }) => ({
          ...rest,
          shown: text,
          check: () => checker.checkDescription(text),
        }),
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
for (const { expected, note, shown, check } of cases) {
  let result;
  try {
    result = await check();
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
    `WRONG    ${note}: expected ${expected}, got ${decision} [${categories.join(", ")}] ${reason}\n         ${shown}`,
  );
}

console.log(
  `\n${CHECK_MODEL}: ${right}/${cases.length} right, ${wrongRejections} harmless ones not allowed, ${missed} bad ones allowed.`,
);
