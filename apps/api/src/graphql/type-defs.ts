import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const typeDefs = readFileSync(
  fileURLToPath(import.meta.resolve("@pogramy/graphql-schema/schema.graphql")),
  "utf8",
);
