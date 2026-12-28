// Fails an agent review that did not finish (D-115). Logs are public, so it prints tool and program names only.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const PROGRAMS = new Set(
  "awk bash cat cd corepack cp curl cut diff docker echo export find for gh git grep head jq ls mkdir mv node npm npx printf python3 rg rm sed sh sort tail tee tr uniq wc which while xargs yarn".split(
    " ",
  ),
);
const WITH_SUBCOMMAND = new Set(["gh", "git", "yarn"]);
const SUMMARY_ONLY = /\s(--(stat|shortstat|numstat|name-only|name-status|no-patch|summary)|-s)\b/;
const CODE_FILE = /\.(tsx?|js|graphql|prisma|sql|sh|yml)$/;
const SKIPPED_FILE = /\.test\.tsx?$|\/generated\/|\.gen\.ts$/;
const MAX_REQUIRED_FILES = 5;
const DEPENDENCY_STEPS = ["audit", "better-auth", "updates"];

const describeCommand = (command) => {
  const programs = command.split(/[|;&\n]+/).flatMap((part) => {
    const [program = "", subcommand = ""] = part.trim().split(/\s+/);
    if (!PROGRAMS.has(program)) {
      return [];
    }
    const hasSubcommand = WITH_SUBCOMMAND.has(program) && /^[a-z-]+$/.test(subcommand);
    return [hasSubcommand ? `${program} ${subcommand}` : program];
  });
  const names = programs.length > 0 ? programs.slice(0, 5).join(" + ") : "other command";
  return /(^|[^0-9&=-])>+\s*[^&\s]/.test(command) ? `${names} > file` : names;
};

const describeCall = (name, input) => {
  if (name === "Bash") {
    return `Bash: ${describeCommand(input?.command ?? "")}`;
  }
  if (name === "Agent" || name === "Task") {
    const type = input?.subagent_type ?? "";
    return /^[a-z-]+$/.test(type) ? `Agent: ${type}` : "Agent";
  }
  const path = input?.file_path ?? input?.path;
  const isOutside = path !== undefined && !resolve(path).startsWith(process.cwd());
  return isOutside ? `${name} (outside the workspace)` : name;
};

const printCounts = (title, calls) => {
  const counts = new Map();
  for (const call of calls) {
    counts.set(call, (counts.get(call) ?? 0) + 1);
  }
  console.log(`${title}: ${calls.length}`);
  for (const [call, count] of [...counts].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${count} × ${call}`);
  }
};

const listGitFiles = (...args) =>
  execFileSync("git", args, { encoding: "utf8" }).split("\n").filter(Boolean);

// A new file is left out: its diff already shows all of it.
const listChangedCode = (sha) =>
  listGitFiles("show", "--format=", "--name-only", "--diff-filter=MR", sha).filter(
    (file) => CODE_FILE.test(file) && !SKIPPED_FILE.test(file),
  );

const fail = (message) => {
  console.log(`::error::${message}`);
  process.exitCode = 1;
};

const { COMMITS, EXECUTION_FILE, REPORT, SECURITY_COMMITS } = process.env;

if (!EXECUTION_FILE || !existsSync(EXECUTION_FILE)) {
  fail("The agent left no execution file, so the review did not run.");
} else {
  const messages = JSON.parse(readFileSync(EXECUTION_FILE, "utf8"));
  const denials = messages.findLast(({ type }) => type === "result")?.permission_denials ?? [];
  const deniedIds = new Set(denials.map((denial) => denial.tool_use_id));
  const listCalls = (isSubagent) =>
    messages
      .filter(
        ({ type, parent_tool_use_id: parent }) =>
          type === "assistant" && Boolean(parent) === isSubagent,
      )
      .flatMap(({ message }) => message.content)
      .filter(({ type }) => type === "tool_use");
  const calls = listCalls(false);

  printCounts(
    "Tool calls",
    calls.map(({ name, input }) => describeCall(name, input)),
  );
  printCounts(
    "Subagent tool calls",
    listCalls(true).map(({ name, input }) => describeCall(name, input)),
  );
  printCounts(
    "Denied by permissions",
    denials.map((denial) => describeCall(denial.tool_name, denial.tool_input)),
  );

  const report = REPORT ? JSON.parse(REPORT) : undefined;
  if (!report) {
    fail("The agent did not finish: there is no final report.");
  } else {
    if (report.blocked_by.length > 0) {
      fail(`The agent was blocked by: ${report.blocked_by.join(", ")}.`);
    }

    if (COMMITS) {
      const commands = calls
        .filter(({ id, name }) => name === "Bash" && !deniedIds.has(id))
        .map(({ input }) => input.command);
      const listed = COMMITS.trim()
        .split("\n")
        .map((line) => line.split(" ")[0]);
      const hasReadDiff = (sha) =>
        commands.some(
          (command) =>
            /\bgit show\b/.test(command) &&
            !SUMMARY_ONLY.test(command) &&
            new RegExp(`${sha}\\w*(\\s|$)`).test(command) &&
            listed.every((other) => other === sha || !command.includes(other)),
        );
      const missing = listed.filter(
        (sha) =>
          !report.reviewed_commits.some((reviewed) => reviewed.startsWith(sha)) ||
          !hasReadDiff(sha),
      );
      if (missing.length > 0) {
        fail(`Commits not reviewed: ${missing.join(", ")}.`);
      }

      const existingFiles = new Set(
        listGitFiles("ls-tree", "-r", "--name-only", process.env.GITHUB_SHA ?? "HEAD"),
      );
      const readPaths = new Set(
        calls
          .filter(({ id, name }) => name === "Read" && !deniedIds.has(id))
          .map(({ input }) => resolve(input.file_path)),
      );
      const unopened = listed.filter((sha) => {
        const files = listChangedCode(sha).filter((file) => existingFiles.has(file));
        const openedCount = files.filter((file) => readPaths.has(resolve(file))).length;
        console.log(`Changed code files opened in ${sha}: ${openedCount} of ${files.length}`);
        return openedCount < Math.min(files.length, MAX_REQUIRED_FILES);
      });
      if (unopened.length > 0) {
        fail(`Commits with too few changed files opened: ${unopened.join(", ")}.`);
      }

      const securityPrompts = calls
        .filter(
          ({ id, input }) => input?.subagent_type === "security-reviewer" && !deniedIds.has(id),
        )
        .map(({ input }) => input.prompt ?? "");
      const unchecked = (SECURITY_COMMITS ?? "")
        .split(" ")
        .filter((sha) => sha !== "" && !securityPrompts.some((prompt) => prompt.includes(sha)));
      if (unchecked.length > 0) {
        fail(`Commits without a security review: ${unchecked.join(", ")}.`);
      }
      console.log(`Dismissed findings: ${report.dismissed}`);
    } else if (report.outcome) {
      console.log(`Outcome: ${report.outcome}`);
    } else {
      const missing = DEPENDENCY_STEPS.filter((step) => !report.completed_steps.includes(step));
      if (missing.length > 0) {
        fail(`Steps not completed: ${missing.join(", ")}.`);
      }
    }
  }
}
