import type { Db } from "../db.js";

export interface GraphQLContext {
  db: Db;
  // Id of the signed-in player; null without a valid session (Better Auth, D-045).
  viewerId: string | null;
}
