import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const input = JSON.parse(readFileSync(0, "utf8"));
const filePath = input.tool_input?.file_path;

if (typeof filePath === "string") {
  const absolutePath = path.resolve(projectDir, filePath);

  if (!path.relative(projectDir, absolutePath).startsWith("..")) {
    try {
      execFileSync(
        path.join(projectDir, "node_modules/.bin/prettier"),
        ["--write", "--ignore-unknown", absolutePath],
        { cwd: projectDir, stdio: "ignore" },
      );
    } catch {
      // A file Prettier cannot parse is reported by lint and typecheck.
    }
  }
}
