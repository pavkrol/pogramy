import type { ApolloServerPlugin } from "@apollo/server";
import {
  type FragmentDefinitionNode,
  GraphQLError,
  Kind,
  type OperationDefinitionNode,
  type SelectionSetNode,
} from "graphql";
import type { GraphQLContext } from "./context.js";

// Root fields the contract marks "public"; everything else needs a session (SR-AUTHZ-01).
// Introspection fields are allowed; introspection itself is off in production (SR-API-01).
const PUBLIC_ROOT_FIELDS: Readonly<Record<string, ReadonlySet<string>>> = {
  query: new Set(["clubs", "referral", "__typename", "__schema", "__type"]),
  mutation: new Set(["__typename"]),
  subscription: new Set(),
};

function rootFieldNames(
  selectionSet: SelectionSetNode,
  fragments: ReadonlyMap<string, FragmentDefinitionNode>,
  names = new Set<string>(),
): Set<string> {
  for (const selection of selectionSet.selections) {
    if (selection.kind === Kind.FIELD) {
      names.add(selection.name.value);
    } else if (selection.kind === Kind.INLINE_FRAGMENT) {
      rootFieldNames(selection.selectionSet, fragments, names);
    } else {
      const fragment = fragments.get(selection.name.value);
      if (fragment) rootFieldNames(fragment.selectionSet, fragments, names);
    }
  }
  return names;
}

export function isPublicOperation(
  operation: OperationDefinitionNode,
  fragments: ReadonlyMap<string, FragmentDefinitionNode>,
): boolean {
  const allowed = PUBLIC_ROOT_FIELDS[operation.operation] ?? new Set<string>();
  return [...rootFieldNames(operation.selectionSet, fragments)].every((name) => allowed.has(name));
}

export const requireSession: ApolloServerPlugin<GraphQLContext> = {
  requestDidStart() {
    return Promise.resolve({
      didResolveOperation({ contextValue, operation, document }) {
        if (contextValue.viewerId) return Promise.resolve();
        const fragments = new Map(
          document.definitions
            .filter((definition) => definition.kind === Kind.FRAGMENT_DEFINITION)
            .map((fragment) => [fragment.name.value, fragment]),
        );
        if (operation && isPublicOperation(operation, fragments)) return Promise.resolve();
        throw new GraphQLError("Sign in required", {
          extensions: { code: "UNAUTHENTICATED", http: { status: 401 } },
        });
      },
    });
  },
};
