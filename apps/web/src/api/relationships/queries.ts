import { RelationshipsDocument, type RelationshipsQuery } from "@pogramy/graphql-client";
import { queryOptions } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

export type Relationships = RelationshipsQuery["me"];
export type RelatedPlayer = Relationships["friends"][number];

// REL-05
export const relationshipsQuery = (playerId: string) =>
  queryOptions({
    queryKey: ["relationships", playerId],
    queryFn: async () => (await graphqlRequest(RelationshipsDocument)).me,
  });
