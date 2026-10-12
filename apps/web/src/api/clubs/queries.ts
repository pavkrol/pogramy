import { ClubsDocument, type ClubsQuery } from "@pogramy/graphql-client";
import { queryOptions } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

export type Club = ClubsQuery["clubs"][number];

export const clubsQuery = queryOptions({
  queryKey: ["clubs"],
  queryFn: async () => (await graphqlRequest(ClubsDocument)).clubs,
  staleTime: 5 * 60_000,
});
