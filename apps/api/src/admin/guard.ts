import type { GraphQLContext } from "../graphql/context.js";
import { viewerIdOf } from "../graphql/context.js";
import { DomainError } from "../graphql/errors.js";

// SR-AUTHZ-02: every admin operation goes through this one check.
export const requireAdmin = async (context: GraphQLContext) => {
  const viewerId = viewerIdOf(context);
  const viewer = await context.loaders.player.load(viewerId);
  if (viewer?.role !== "ADMIN") {
    throw new DomainError("FORBIDDEN");
  }
  return viewerId;
};

export const adminOnly =
  <TArgs, TResult>(
    resolve: (adminId: string, args: TArgs, context: GraphQLContext) => Promise<TResult> | TResult,
  ) =>
  async (_parent: unknown, args: TArgs, context: GraphQLContext) =>
    resolve(await requireAdmin(context), args, context);
