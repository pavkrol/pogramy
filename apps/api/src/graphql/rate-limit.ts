import type { ApolloServerPlugin } from "@apollo/server";
import {
  type DocumentNode,
  type FieldNode,
  type FragmentDefinitionNode,
  Kind,
  type OperationDefinitionNode,
  OperationTypeNode,
  type SelectionSetNode,
} from "graphql";

import type { GraphQLContext } from "./context.js";
import { DomainError } from "./errors.js";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

type Window = readonly [limit: number, lengthMs: number];

// SR-API-04: every mutation counts; those that notify other players and have no limit of their own count twice.
const PER_PLAYER: Window[] = [
  [60, MINUTE_MS],
  [600, HOUR_MS],
];
const PER_IP: Window[] = [[120, MINUTE_MS]];
const PER_FIELD: Readonly<Record<string, Window[]>> = {
  sendFriendRequest: [[20, HOUR_MS]],
  follow: [[60, HOUR_MS]],
};

interface Counter {
  startedAt: number;
  count: number;
}

// D-107: in the API process; one instance is enough while the API runs on a single one.
export class RateLimiter {
  private readonly counters = new Map<string, Counter>();

  constructor(private readonly now: () => number = Date.now) {}

  // All windows are checked before any is counted, so a refused request uses up nothing.
  tryTake(buckets: { key: string; windows: Window[] }[], amount: number): boolean {
    const time = this.now();
    const entries = buckets.flatMap(({ key, windows }) =>
      windows.map(([limit, lengthMs]) => {
        const id = `${key}:${lengthMs}`;
        const counter = this.counters.get(id);
        const current =
          counter && time - counter.startedAt < lengthMs ? counter : { startedAt: time, count: 0 };
        return { id, current, limit };
      }),
    );
    if (entries.some(({ current, limit }) => current.count + amount > limit)) {
      return false;
    }
    for (const { id, current } of entries) {
      this.counters.set(id, { startedAt: current.startedAt, count: current.count + amount });
    }
    this.prune(time);
    return true;
  }

  private prune(time: number) {
    if (this.counters.size < 10_000) {
      return;
    }
    for (const [id, counter] of this.counters) {
      if (time - counter.startedAt >= HOUR_MS) {
        this.counters.delete(id);
      }
    }
  }
}

// Aliases count: `a: follow(…) b: follow(…)` is two actions.
const rootFields = (
  selectionSet: SelectionSetNode,
  fragments: ReadonlyMap<string, FragmentDefinitionNode>,
  seen: ReadonlySet<string> = new Set(),
): FieldNode[] =>
  selectionSet.selections.flatMap((selection) => {
    if (selection.kind === Kind.FIELD) {
      return [selection];
    }
    if (selection.kind === Kind.INLINE_FRAGMENT) {
      return rootFields(selection.selectionSet, fragments, seen);
    }
    const name = selection.name.value;
    const fragment = fragments.get(name);
    return fragment && !seen.has(name)
      ? rootFields(fragment.selectionSet, fragments, new Set([...seen, name]))
      : [];
  });

export const mutationFields = (operation: OperationDefinitionNode, document: DocumentNode) => {
  const fragments = new Map(
    document.definitions
      .filter((definition) => definition.kind === Kind.FRAGMENT_DEFINITION)
      .map((fragment) => [fragment.name.value, fragment]),
  );
  return rootFields(operation.selectionSet, fragments).filter(
    (field) => field.name.value !== "__typename",
  );
};

export const mutationRateLimit = (
  limiter = new RateLimiter(),
): ApolloServerPlugin<GraphQLContext> => ({
  requestDidStart: () =>
    Promise.resolve({
      didResolveOperation: ({ contextValue, operation, document }) => {
        if (operation?.operation !== OperationTypeNode.MUTATION) {
          return Promise.resolve();
        }
        const fields = mutationFields(operation, document).map((field) => field.name.value);
        const { viewerId, isDemo, ip } = contextValue;
        // D-106: visitors share the demo account, so one of them cannot use up the others' limit.
        const player = viewerId && (isDemo ? `player:${viewerId}:${ip}` : `player:${viewerId}`);
        const buckets = [
          { key: `ip:${ip}`, windows: PER_IP },
          ...(player ? [{ key: player, windows: PER_PLAYER }] : []),
        ];
        const isAllowed =
          limiter.tryTake(buckets, fields.length) &&
          fields.every((field) => {
            const windows = PER_FIELD[field];
            return (
              !windows || !player || limiter.tryTake([{ key: `${player}:${field}`, windows }], 1)
            );
          });
        if (!isAllowed) {
          throw new DomainError("TOO_MANY_REQUESTS", "Too many requests", {
            http: { status: 429 },
          });
        }
        return Promise.resolve();
      },
    }),
});
