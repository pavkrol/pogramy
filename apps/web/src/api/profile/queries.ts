import { MyProfileDocument, type MyProfileQuery } from "@pogramy/graphql-client";
import { queryOptions } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

export type MyProfile = MyProfileQuery["me"]["profile"];

// PRO-02
export const myProfileQuery = (playerId: string) =>
  queryOptions({
    queryKey: ["my-profile", playerId],
    queryFn: async () => (await graphqlRequest(MyProfileDocument)).me.profile,
  });
