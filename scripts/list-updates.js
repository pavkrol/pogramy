// Prepares the input of the weekly dependency review without using the agent (D-115).
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, globSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const MIN_AGE_DAYS = 3; // SR-DEP-05
const DAY_MS = 24 * 60 * 60 * 1000;
const PARALLEL_REQUESTS = 10;
const RECENT_VERSIONS = 8;
const REGISTRY = "https://registry.npmjs.org";
const BETTER_AUTH_ADVISORIES =
  "https://api.github.com/repos/better-auth/better-auth/security-advisories?per_page=100";

const outputPath = process.argv[2];

if (!outputPath) {
  process.stderr.write("Usage: node scripts/list-updates.js <output file>\n");
  process.exit(1);
}

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));

const parseVersion = (version) => {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  return match ? match.slice(1).map(Number) : undefined;
};

const compareVersions = (a, b) => {
  const [left, right] = [parseVersion(a), parseVersion(b)];
  const index = left.findIndex((part, position) => part !== right[position]);
  return index === -1 ? 0 : left[index] - right[index];
};

const fetchJson = async (url, headers = {}) => {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}`);
  }
  return response.json();
};

const mapInBatches = async (items, callback) => {
  const results = [];
  for (let start = 0; start < items.length; start += PARALLEL_REQUESTS) {
    const batch = items.slice(start, start + PARALLEL_REQUESTS);
    results.push(...(await Promise.all(batch.map(callback))));
  }
  return results;
};

const listDependencies = () => {
  const manifests = ["package.json", ...globSync("{apps,packages}/*/package.json")];
  const dependencies = new Map();
  for (const manifest of manifests) {
    const { dependencies: runtime, devDependencies: development } = readJson(manifest);
    for (const [name, range] of Object.entries({ ...development, ...runtime })) {
      if (range.startsWith("workspace:")) {
        continue;
      }
      const installed = [path.dirname(manifest), "."]
        .map((directory) => path.join(directory, "node_modules", name, "package.json"))
        .find((file) => existsSync(file));
      if (!installed) {
        throw new Error(`${name} from ${manifest} is not installed`);
      }
      const { version } = readJson(installed);
      const key = `${name}@${version}`;
      const known = dependencies.get(key) ?? { name, version, range, usedIn: [] };
      dependencies.set(key, { ...known, usedIn: [...known.usedIn, manifest] });
    }
  }
  return [...dependencies.values()];
};

const listStableVersions = ({ versions, time }) =>
  Object.keys(versions)
    .filter((version) => parseVersion(version) && !versions[version].deprecated)
    .sort(compareVersions)
    .map((version) => ({ version, published: time[version] }));

const isOldEnough = ({ published }) =>
  Date.now() - new Date(published).getTime() >= MIN_AGE_DAYS * DAY_MS;

const isCompatible = (current, range, candidate) => {
  const [major, minor] = parseVersion(current);
  const [candidateMajor, candidateMinor] = parseVersion(candidate);
  const isMinorFixed = major === 0 || range.startsWith("~");
  return candidateMajor === major && (!isMinorFixed || candidateMinor === minor);
};

const findUpdate = async ({ name, version, range, usedIn }) => {
  if (!parseVersion(version)) {
    return { name, current: version, usedIn, note: "installed version is a prerelease" };
  }
  const document = await fetchJson(`${REGISTRY}/${name.replace("/", "%2f")}`);
  const latest = document["dist-tags"].latest;
  const newer = listStableVersions(document).filter(
    (candidate) =>
      compareVersions(candidate.version, version) > 0 &&
      (!parseVersion(latest) || compareVersions(candidate.version, latest) <= 0),
  );
  const compatible = newer.filter((candidate) => isCompatible(version, range, candidate.version));
  return {
    name,
    current: version,
    range,
    usedIn,
    update: compatible.findLast(isOldEnough),
    tooYoung: compatible.findLast((candidate) => !isOldEnough(candidate)),
    major: newer.findLast((candidate) => !isCompatible(version, range, candidate.version)),
  };
};

const runAudit = () => {
  const { stdout, status } = spawnSync("yarn", ["npm", "audit", "--all", "--recursive", "--json"], {
    encoding: "utf8",
    maxBuffer: 50 * 1024 * 1024,
  });
  const lines = (stdout ?? "").split("\n").filter((line) => line.trim() !== "");
  const results = lines
    .map((line) => JSON.parse(line))
    .filter(({ value, children }) => value && children)
    .map(({ value, children }) => ({ name: value, ...children }));
  if (status !== 0 && results.length === 0) {
    throw new Error("yarn npm audit failed without a result");
  }
  return results;
};

const addRecentVersions = async (result) => {
  const document = await fetchJson(`${REGISTRY}/${result.name.replace("/", "%2f")}`);
  return { ...result, recentVersions: listStableVersions(document).slice(-RECENT_VERSIONS) };
};

const listBetterAuthAdvisories = async (dependencies) => {
  const token = process.env.GH_TOKEN;
  const advisories = await fetchJson(
    BETTER_AUTH_ADVISORIES,
    token ? { authorization: `Bearer ${token}` } : {},
  );
  const isAffected = ({ package: { name }, patched_versions: patched }) =>
    dependencies.some(
      (dependency) =>
        dependency.name === name &&
        (!parseVersion(patched ?? "") || compareVersions(patched, dependency.version) > 0) &&
        !/-/.test(patched ?? ""),
    );
  return advisories
    .filter(({ severity }) => severity === "high" || severity === "critical")
    .filter(({ vulnerabilities }) => vulnerabilities.some(isAffected))
    .map(({ ghsa_id: id, severity, summary, html_url: url, vulnerabilities }) => ({
      id,
      severity,
      summary,
      url,
      vulnerabilities: vulnerabilities.filter(isAffected),
    }));
};

const dependencies = listDependencies();
const audit = runAudit();
const isDeprecation = ({ ID: id }) => String(id).endsWith("(deprecation)");
const [checked, vulnerabilities, betterAuth] = await Promise.all([
  mapInBatches(dependencies, findUpdate),
  mapInBatches(
    audit.filter((result) => !isDeprecation(result)),
    addRecentVersions,
  ),
  listBetterAuthAdvisories(dependencies),
]);

const report = {
  vulnerabilities,
  betterAuth,
  updates: checked.filter(({ update }) => update),
  leftOut: checked.filter(
    ({ update, tooYoung, major, note }) => !update && (tooYoung || major || note),
  ),
  deprecations: audit.filter(isDeprecation).map(({ name, Issue: issue }) => ({ name, issue })),
};
writeFileSync(outputPath, JSON.stringify(report, null, 2));

for (const [section, entries] of Object.entries(report)) {
  console.log(`${section}: ${entries.length}`);
}

const hasWork = vulnerabilities.length + betterAuth.length + report.updates.length > 0;
if (!hasWork) {
  console.log("Nothing to review.");
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, "skip=true\n");
  }
}
