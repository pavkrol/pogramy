import {
  ReferralLinkDocument,
  ReferralPreviewDocument,
  type ReferralPreviewQuery,
} from "@pogramy/graphql-client";
import { queryOptions } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

export type ReferralCreator = NonNullable<ReferralPreviewQuery["referral"]["creator"]>;

// REF-01, D-103
export const referralLinkQuery = (playerId: string) =>
  queryOptions({
    queryKey: ["referral-link", playerId],
    queryFn: async () => (await graphqlRequest(ReferralLinkDocument)).me.referralLink,
  });

// REF-03, REF-04: public; the relationship only for a signed-in viewer.
export const referralPreviewQuery = (token: string, isSignedIn: boolean) =>
  queryOptions({
    queryKey: ["referral-preview", token, isSignedIn],
    queryFn: async () =>
      (await graphqlRequest(ReferralPreviewDocument, { token, isSignedIn })).referral,
  });
