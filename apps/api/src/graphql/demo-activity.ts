import type { ApolloServerPlugin } from "@apollo/server";
import { OperationTypeNode } from "graphql";

import { recordDemoEvents } from "../demo/events.js";
import type { GraphQLContext } from "./context.js";
import { mutationFields } from "./rate-limit.js";

// D-112: one event per mutation in the demo account, with its error code; no arguments, no results.
export const demoActivityLog: ApolloServerPlugin<GraphQLContext> = {
  requestDidStart: () =>
    Promise.resolve({
      willSendResponse: ({ contextValue, operation, document, response }) => {
        const { demoVisitId, db, log } = contextValue;
        if (!demoVisitId || operation?.operation !== OperationTypeNode.MUTATION || !document) {
          return Promise.resolve();
        }
        const errors =
          response.body.kind === "single" ? (response.body.singleResult.errors ?? []) : [];
        // An error without a path (e.g. the rate limit) stops every field.
        const findErrorCode = (responseKey: string) => {
          const error =
            errors.find((candidate) => candidate.path?.[0] === responseKey) ??
            errors.find((candidate) => candidate.path === undefined);
          if (!error) {
            return null;
          }
          const code = error.extensions?.code;
          return typeof code === "string" ? code : "UNKNOWN";
        };
        recordDemoEvents(
          db,
          log,
          mutationFields(operation, document).map((field) => ({
            visitId: demoVisitId,
            kind: "MUTATION",
            operation: field.name.value,
            errorCode: findErrorCode(field.alias?.value ?? field.name.value),
          })),
        );
        return Promise.resolve();
      },
    }),
};
