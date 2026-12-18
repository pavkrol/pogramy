import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const WEB_SOURCE = "apps/web/src";
const CATALOGS = "packages/i18n/locales";
// TanStack Router file routes use `index.tsx` and `$param.tsx` by convention.
const SKIPPED = new Set(["apps/web/src/routes", "apps/web/src/routeTree.gen.ts"]);
const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*(\.[a-z0-9]+)*$/;
const BARREL = /^index\.tsx?$/;
const INFLECTED_NAME = /\bPogram(ach|ami|ów|om)(?!\p{L})/u;

const listFiles = (directory) =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.posix.join(directory, entry.name);
    if (SKIPPED.has(entryPath)) {
      return [];
    }
    return entry.isDirectory() ? listFiles(entryPath) : [entryPath];
  });

const problems = [];

for (const filePath of listFiles(WEB_SOURCE)) {
  const name = path.posix.basename(filePath);
  if (!KEBAB_CASE.test(name)) {
    problems.push(`${filePath}: file names are kebab-case (apps/web/CLAUDE.md)`);
  }
  if (BARREL.test(name)) {
    problems.push(`${filePath}: no index barrel files, import from the file itself`);
  }
}

for (const filePath of listFiles(CATALOGS).filter((file) => file.endsWith(".po"))) {
  readFileSync(filePath, "utf8")
    .split("\n")
    .forEach((line, index) => {
      if (INFLECTED_NAME.test(line)) {
        problems.push(`${filePath}:${index + 1}: never inflect „Pogramy” (CLAUDE.md, Language)`);
      }
    });
}

if (problems.length > 0) {
  process.stderr.write(`${problems.join("\n")}\n`);
  process.exit(1);
}
