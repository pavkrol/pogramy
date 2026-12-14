import {
  type ASTVisitor,
  type FragmentDefinitionNode,
  GraphQLError,
  Kind,
  type SelectionSetNode,
  type ValidationContext,
} from "graphql";

// SR-API-03: our deepest operation is 5 levels and the largest has 52 fields.
export const MAX_TOKENS = 2000;
export const MAX_DEPTH = 8;
export const MAX_FIELDS = 300;

const INTROSPECTION_FIELDS = new Set(["__schema", "__type"]);

interface Shape {
  depth: number;
  fields: number;
}

const shapeOf = (
  selectionSet: SelectionSetNode,
  fragmentOf: (name: string) => FragmentDefinitionNode | null | undefined,
  path: ReadonlySet<string> = new Set(),
): Shape => {
  let depth = 0;
  let fields = 0;
  for (const selection of selectionSet.selections) {
    if (selection.kind === Kind.FIELD) {
      const inner = selection.selectionSet
        ? shapeOf(selection.selectionSet, fragmentOf, path)
        : { depth: 0, fields: 0 };
      depth = Math.max(depth, inner.depth + 1);
      fields += inner.fields + 1;
    } else {
      const name = selection.kind === Kind.FRAGMENT_SPREAD ? selection.name.value : undefined;
      // A fragment cycle is reported by the standard rules; here it only must not loop.
      if (name !== undefined && path.has(name)) {
        continue;
      }
      const inner =
        selection.kind === Kind.INLINE_FRAGMENT
          ? shapeOf(selection.selectionSet, fragmentOf, path)
          : (() => {
              const fragment = name === undefined ? undefined : fragmentOf(name);
              return fragment && name !== undefined
                ? shapeOf(fragment.selectionSet, fragmentOf, new Set([...path, name]))
                : { depth: 0, fields: 0 };
            })();
      depth = Math.max(depth, inner.depth);
      fields += inner.fields;
    }
  }
  return { depth, fields };
};

// Apollo answers introspection only outside production (SR-API-01), and its query is deeper.
const isIntrospection = (selectionSet: SelectionSetNode) =>
  selectionSet.selections.every(
    (selection) =>
      selection.kind === Kind.FIELD &&
      (INTROSPECTION_FIELDS.has(selection.name.value) || selection.name.value === "__typename"),
  );

export const operationLimits = (context: ValidationContext): ASTVisitor => ({
  OperationDefinition: (operation) => {
    if (isIntrospection(operation.selectionSet)) {
      return;
    }
    const { depth, fields } = shapeOf(operation.selectionSet, (name) => context.getFragment(name));
    if (depth > MAX_DEPTH) {
      context.reportError(new GraphQLError(`The query is deeper than ${MAX_DEPTH} levels`));
    }
    if (fields > MAX_FIELDS) {
      context.reportError(new GraphQLError(`The query selects more than ${MAX_FIELDS} fields`));
    }
  },
});
