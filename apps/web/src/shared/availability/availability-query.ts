import { MyAvailabilityDocument } from "@pogramy/graphql-client";
import { queryOptions } from "@tanstack/react-query";

import { graphqlRequest } from "@/shared/lib/graphql";

export const availabilityQuery = (playerId: string) =>
  queryOptions({
    queryKey: ["availability", playerId],
    queryFn: async () => (await graphqlRequest(MyAvailabilityDocument)).me.availability,
  });
