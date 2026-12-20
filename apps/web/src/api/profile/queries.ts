import {
  MyPhotoDocument,
  type MyPhotoQuery,
  MyProfileDocument,
  type MyProfileQuery,
} from "@pogramy/graphql-client";
import { queryOptions } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

export type MyProfile = MyProfileQuery["me"]["profile"];

// PRO-02
export const myProfileQuery = (playerId: string) =>
  queryOptions({
    queryKey: ["my-profile", playerId],
    queryFn: async () => {
      const { me } = await graphqlRequest(MyProfileDocument);
      return { ...me.profile, descriptionReview: me.descriptionReview };
    },
  });

export type MyPhoto = MyPhotoQuery["me"];

// PRO-05, D-108: the approved photo and the one waiting for the admin, or its rejection.
export const myPhotoQuery = queryOptions({
  queryKey: ["my-photo"],
  queryFn: async () => (await graphqlRequest(MyPhotoDocument)).me,
});
