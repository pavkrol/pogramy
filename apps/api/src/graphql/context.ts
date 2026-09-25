import type { Db } from "../db.js";

export interface GraphQLContext {
  db: Db;
  // Id of the signed-in player; null until authentication is implemented (tech-stack.md, "Open").
  viewerId: string | null;
}
