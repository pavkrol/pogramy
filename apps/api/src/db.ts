import { PrismaPg } from "@prisma/adapter-pg";

import { type Prisma, PrismaClient } from "./generated/prisma/client.js";

export type Db = InstanceType<typeof PrismaClient>;
export type Tx = Prisma.TransactionClient;

export const createDb = (databaseUrl: string): Db =>
  new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });
