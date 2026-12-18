import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const GENERATED_FILES = [
  { pattern: /^apps\/api\/src\/graphql\/generated\//, command: "yarn codegen" },
  { pattern: /^packages\/graphql-client\/src\/generated\//, command: "yarn codegen" },
  {
    pattern: /^apps\/api\/src\/generated\/prisma\//,
    command: "yarn workspace @pogramy/api prisma:generate",
  },
  {
    pattern: /^apps\/web\/src\/routeTree\.gen\.ts$/,
    command: "yarn workspace @pogramy/web build",
  },
  { pattern: /^packages\/tokens\/theme\.css$/, command: "yarn workspace @pogramy/tokens build" },
];
const MIGRATION = /^apps\/api\/prisma\/migrations\/[^/]+\/migration\.sql$/;

const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

const deny = (reason) => {
  process.stderr.write(`${reason}\n`);
  process.exit(2);
};

const isCommitted = (relativePath) => {
  try {
    execFileSync("git", ["cat-file", "-e", `HEAD:${relativePath}`], {
      cwd: projectDir,
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
};

const input = JSON.parse(readFileSync(0, "utf8"));
const filePath = input.tool_input?.file_path;

if (typeof filePath === "string") {
  const relativePath = path
    .relative(projectDir, path.resolve(projectDir, filePath))
    .split(path.sep)
    .join("/");
  const generated = GENERATED_FILES.find(({ pattern }) => pattern.test(relativePath));

  if (generated) {
    deny(
      `${relativePath} is generated (CLAUDE.md, Generated files). Change its source and run \`${generated.command}\`.`,
    );
  }
  if (MIGRATION.test(relativePath) && isCommitted(relativePath)) {
    deny(
      `${relativePath} is an applied migration and Prisma checks its checksum. Add a new migration instead.`,
    );
  }
}
