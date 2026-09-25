import type { CodegenConfig } from "@graphql-codegen/cli";

// One codegen config for every consumer of the contract. Output paths are relative to this package.
// The web and mobile operations (client preset) are added here once packages/graphql-client exists.
const config: CodegenConfig = {
  schema: "schema.graphql",
  emitLegacyCommonJSImports: false,
  generates: {
    "../../apps/api/src/graphql/generated/resolvers-types.ts": {
      plugins: ["typescript", "typescript-resolvers"],
      config: {
        useTypeImports: true,
        // String unions match Prisma's enum types 1:1 (values are identical by convention).
        enumsAsTypes: true,
        contextType: "../context.js#GraphQLContext",
        // Resolvers return Prisma rows; derived and relation fields get their own resolvers.
        mapperTypeSuffix: "Model",
        mappers: {
          Player: "../../generated/prisma/client.js#Player",
          Me: "../../generated/prisma/client.js#Player",
          AdminPlayer: "../../generated/prisma/client.js#Player",
          Club: "../../generated/prisma/client.js#Club",
          RecurringWindow: "../../generated/prisma/client.js#RecurringWindow",
          OneOffWindow: "../../generated/prisma/client.js#OneOffWindow",
          Invitation: "../../generated/prisma/client.js#Invitation",
          Message: "../../generated/prisma/client.js#Message",
          AttendanceCheck: "../../generated/prisma/client.js#AttendanceCheck",
          FriendRequest: "../../generated/prisma/client.js#FriendRequest",
          Referral: "../../generated/prisma/client.js#Referral",
          ClubSuggestion: "../../generated/prisma/client.js#ClubSuggestion",
          Report: "../../generated/prisma/client.js#Report",
        },
        // Internal representations; the scalar implementations live in apps/api/src/graphql/scalars.ts.
        scalars: {
          DateTime: "Date",
          Date: "string",
          LocalTime: "number",
        },
        strictScalars: true,
      },
    },
  },
};

export default config;
