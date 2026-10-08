import { MeDocument } from "@pogramy/graphql-client";
import { queryOptions } from "@tanstack/react-query";

import { graphqlRequest } from "@/shared/lib/graphql";

// Keyed by player, so a different account signing in on the same device never sees a cached profile.
export const meQuery = (playerId: string) =>
  queryOptions({
    queryKey: ["me", playerId],
    queryFn: async () => (await graphqlRequest(MeDocument)).me,
  });
