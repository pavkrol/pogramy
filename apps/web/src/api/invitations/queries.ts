import {
  type InvitationBox,
  type InvitationCardFragment,
  InvitationsDocument,
  type InvitationStatus,
} from "@pogramy/graphql-client";
import { queryOptions } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

export type Invitation = InvitationCardFragment;

export interface InvitationsFilter {
  box?: InvitationBox;
  status?: InvitationStatus[];
  from?: string;
  to?: string;
}

// GAME-04, D-078
export const invitationsQuery = (filter: InvitationsFilter) =>
  queryOptions({
    queryKey: ["invitations", filter],
    queryFn: async () => (await graphqlRequest(InvitationsDocument, filter)).invitations,
    staleTime: 30_000,
  });
