import { type AvailabilityFieldsFragment, MyAvailabilityDocument } from "@pogramy/graphql-client";
import { queryOptions } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

export type Availability = AvailabilityFieldsFragment;

export const availabilityQuery = (playerId: string) =>
  queryOptions({
    queryKey: ["availability", playerId],
    queryFn: async () => (await graphqlRequest(MyAvailabilityDocument)).me.availability,
  });
