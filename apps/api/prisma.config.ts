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
    // process.env, not env(): `prisma generate` must work without DATABASE_URL.
    url: process.env.DATABASE_URL,
  },
});
