/** @type {import("lint-staged").Configuration} */
export default {
  "*.{ts,tsx,js,mjs,cjs}": ["eslint --fix", "prettier --write"],
  "*.{json,md,yml,yaml,graphql,css,html}": "prettier --write",
  // A contract or operation change regenerates the typed code in the same commit.
  "packages/{graphql-schema/schema.graphql,graphql-client/src/operations/*.graphql}": () => [
    "yarn codegen",
    "git add apps/api/src/graphql/generated packages/graphql-client/src/generated",
  ],
};
