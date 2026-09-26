import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "./generated/prisma/client.js";

export type Db = InstanceType<typeof PrismaClient>;

export const createDb = (databaseUrl: string): Db =>
  new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
