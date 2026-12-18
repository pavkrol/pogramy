import { readFileSync } from "node:fs";

const SCISSORS = "# ------------------------ >8 ------------------------";

const messagePath = process.argv[2];

if (!messagePath) {
  process.stderr.write("Usage: node scripts/check-commit-msg.js <commit message file>\n");
  process.exit(1);
}

const message = readFileSync(messagePath, "utf8").split(SCISSORS)[0] ?? "";
const lines = message
  .split("\n")
  .filter((line) => !line.startsWith("#"))
  .filter((line) => line.trim() !== "");

if (lines.length !== 1) {
  process.stderr.write(
    `A commit message is one line, no body, no trailers (CLAUDE.md). This one has ${lines.length}.\n`,
  );
  process.exit(1);
}
