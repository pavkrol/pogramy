import type { CodegenConfig } from "@graphql-codegen/cli";

// Output paths are relative to this package.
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
          Conversation: "../../conversations/service.js#ConversationView",
          AttendanceCheck: "../../generated/prisma/client.js#AttendanceCheck",
          Absence: "../../ratings/disputes.js#AbsenceView",
          FriendRequest: "../../generated/prisma/client.js#FriendRequest",
          Referral: "../../generated/prisma/client.js#Referral",
          ClubSuggestion: "../../generated/prisma/client.js#ClubSuggestion",
          Report: "../../generated/prisma/client.js#Report",
          Notification: "../../generated/prisma/client.js#Notification",
          ReportMessage: "../../admin/reports.js#ReportMessageView",
          AdminClub: "../../generated/prisma/client.js#Club",
          AdminAction: "../../generated/prisma/client.js#AdminAction",
          DemoEvent: "../../generated/prisma/client.js#DemoEvent",
          Admin: "../../admin/players.js#AdminView",
          PhotoReview: "../../generated/prisma/client.js#ProfilePhoto",
          AdminPhoto: "../../photos/service.js#AdminPhotoView",
          DescriptionReview: "../../generated/prisma/client.js#ProfileDescription",
          AdminDescription: "../../moderation/descriptions.js#AdminDescriptionView",
        },
        // Implemented in apps/api/src/graphql/scalars.ts.
        scalars: {
          DateTime: "Date",
          Date: "string",
          LocalTime: "number",
        },
        strictScalars: true,
      },
    },
    "../graphql-client/src/generated/": {
      documents: "../graphql-client/src/operations/*.graphql",
      preset: "client",
      presetConfig: { fragmentMasking: false },
      config: {
        useTypeImports: true,
        enumsAsTypes: true,
        // Documents as plain strings: clients send them with fetch, without the graphql runtime.
        documentMode: "string",
        scalars: {
          DateTime: "string",
          Date: "string",
          LocalTime: "string",
        },
        strictScalars: true,
      },
    },
  },
};

export default config;
