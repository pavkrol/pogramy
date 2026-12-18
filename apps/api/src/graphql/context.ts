import type { FastifyBaseLogger } from "fastify";

import type { Db } from "../db.js";
import type { EmailSender } from "../email/email.js";
import type { Storage } from "../storage/storage.js";
import { DomainError } from "./errors.js";
import type { Loaders } from "./loaders.js";

export interface GraphQLContext {
  db: Db;
  viewerId: string | null;
  // D-106: the shared demo account; its rate limits count per visitor (SR-API-04).
  isDemo: boolean;
  // D-112: the demo session's id, which groups its activity into one visit; null outside the demo.
  demoVisitId: string | null;
  ip: string;
  loaders: Loaders;
  email: EmailSender;
  storage: Storage;
  // Links shown to players point to the web app (REF-01).
  webUrl: string;
  log: FastifyBaseLogger;
}

// requireSession already rejects private operations without a session; this narrows the type.
export const viewerIdOf = ({ viewerId }: GraphQLContext): string => {
  if (!viewerId) {
    throw new DomainError("UNAUTHENTICATED");
  }
  return viewerId;
};
