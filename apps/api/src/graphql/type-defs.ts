import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// The contract lives in @pogramy/graphql-schema; the API serves it as is.
export const typeDefs = readFileSync(
  fileURLToPath(import.meta.resolve("@pogramy/graphql-schema/schema.graphql")),
  "utf8",
);
