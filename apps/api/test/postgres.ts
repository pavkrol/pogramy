import { execFileSync } from "node:child_process";

import { PostgreSqlContainer } from "@testcontainers/postgresql";
import type { TestProject } from "vitest/node";

import { createDb } from "../src/db.js";

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

const setup = async (project: TestProject) => {
  const container = await new PostgreSqlContainer("postgres:18").start();
  const databaseUrl = container.getConnectionUri();
  execFileSync("yarn", ["prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: "ignore",
  });
  // The launch clubs migration (D-018) fills the table; tests create the clubs they need.
  const db = createDb(databaseUrl);
  await db.$executeRawUnsafe("TRUNCATE clubs CASCADE");
  await db.$disconnect();
  project.provide("databaseUrl", databaseUrl);

  return async () => {
    await container.stop();
  };
};

export default setup;
