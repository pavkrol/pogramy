import { PlayerDocument, type PlayerQuery } from "@pogramy/graphql-client";
import { queryOptions } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

export type PlayerProfile = NonNullable<PlayerQuery["player"]>;

// PRO-03
export const playerQuery = (playerId: string) =>
  queryOptions({
    queryKey: ["player", playerId],
    queryFn: async () => (await graphqlRequest(PlayerDocument, { id: playerId })).player,
    staleTime: 30_000,
  });
