import { ClubsDocument } from "@pogramy/graphql-client";
import { queryOptions } from "@tanstack/react-query";

import { graphqlRequest } from "@/shared/lib/graphql";

export const clubsQuery = queryOptions({
  queryKey: ["clubs"],
  queryFn: async () => (await graphqlRequest(ClubsDocument)).clubs,
  staleTime: 5 * 60_000,
});
