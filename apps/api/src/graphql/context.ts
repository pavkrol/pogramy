import type { Db } from "../db.js";
import { DomainError } from "./errors.js";

export interface GraphQLContext {
  db: Db;
  viewerId: string | null;
}

// requireSession already rejects private operations without a session; this narrows the type.
export const viewerIdOf = ({ viewerId }: GraphQLContext): string => {
  if (!viewerId) {
    throw new DomainError("UNAUTHENTICATED");
  }
  return viewerId;
};
