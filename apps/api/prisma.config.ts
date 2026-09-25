import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma 7 keeps the connection URL here instead of schema.prisma.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // process.env instead of env(): `prisma generate` needs no database, so it must not fail
    // when DATABASE_URL is unset (CI, fresh install). Commands that connect still require it.
    url: process.env.DATABASE_URL,
  },
});
