import {
  type LevelAssessment,
  RateInviteeDocument,
  RateInviterDocument,
} from "@pogramy/graphql-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

export type Rating =
  | {
      kind: "INVITER_RATES_INVITEE";
      id: string;
      attended: boolean;
      levelAssessment?: LevelAssessment;
    }
  | { kind: "INVITEE_RATES_INVITER"; id: string; levelAssessment: LevelAssessment };

const rate = async (rating: Rating) =>
  rating.kind === "INVITER_RATES_INVITEE"
    ? (
        await graphqlRequest(RateInviteeDocument, {
          id: rating.id,
          attended: rating.attended,
          levelAssessment: rating.levelAssessment,
        })
      ).rateInvitee
    : (
        await graphqlRequest(RateInviterDocument, {
          id: rating.id,
          levelAssessment: rating.levelAssessment,
        })
      ).rateInviter;

// GAME-10, GAME-12: the Start tile, game cards and the rated player's aggregates change.
export const useRate = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: rate,
    onSuccess: () =>
      Promise.all(
        [["ratings"], ["invitations"], ["player"]].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
};
