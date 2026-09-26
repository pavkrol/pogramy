import type { Db } from "../db.js";

export interface GraphQLContext {
  db: Db;
  viewerId: string | null;
}
