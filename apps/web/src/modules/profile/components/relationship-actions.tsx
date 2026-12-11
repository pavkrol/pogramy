import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";
import { Check, Clock, Eye, UserRoundCheck, UserRoundPlus } from "lucide-react";
import { useState } from "react";

import { FAILURE, inlineFailure } from "@/api/errors";
import type { PlayerProfile } from "@/api/players/queries";
import {
  useCancelFriendRequest,
  useFollow,
  useRemoveFriend,
  useRespondToFriendRequest,
  useSendFriendRequest,
  useUnfollow,
} from "@/api/relationships/mutations";
import { relationshipsQuery } from "@/api/relationships/queries";
import { ConfirmSheet } from "@/shared/components/confirm-sheet";
import { showToast } from "@/shared/lib/toasts";
import { Button } from "@/shared/ui/button";

const RELATIONSHIP_ERRORS = {
  get NOT_FOUND() {
    return t`Ten profil jest już niedostępny.`;
  },
};

interface RelationshipActionsProps {
  player: Pick<PlayerProfile, "id" | "relationship" | "followedByMe">;
  viewerId: string;
}

// REL-01…04, D-101: a friendship replaces following, so friends see no „Obserwuj”.
export const RelationshipActions = ({ player, viewerId }: RelationshipActionsProps) => {
  const { relationship, followedByMe: isFollowed } = player;
  const hasPendingRequest =
    relationship === "FRIEND_REQUEST_SENT" || relationship === "FRIEND_REQUEST_RECEIVED";
  const { data: relationships } = useQuery({
    ...relationshipsQuery(viewerId),
    enabled: hasPendingRequest,
  });
  const send = useSendFriendRequest();
  const respond = useRespondToFriendRequest();
  const cancel = useCancelFriendRequest();
  const remove = useRemoveFriend();
  const follow = useFollow();
  const unfollow = useUnfollow();
  const [confirming, setConfirming] = useState<"cancel" | "remove" | null>(null);

  const mutations = [send, respond, cancel, remove, follow, unfollow];
  const isPending = mutations.some((mutation) => mutation.isPending);
  const failure = mutations
    .map((mutation) => inlineFailure(mutation.error, FAILURE.relationship, RELATIONSHIP_ERRORS))
    .find(Boolean);
  const sentId = relationships?.friendRequests.outgoing.find(
    (request) => request.receiver.id === player.id,
  )?.id;
  const receivedId = relationships?.friendRequests.incoming.find(
    (request) => request.sender.id === player.id,
  )?.id;

  const answer = (accept: boolean) => {
    if (receivedId) {
      respond.mutate(
        { id: receivedId, accept },
        {
          onSuccess: () =>
            showToast({
              tone: "success",
              title: accept ? t`Zaproszenie przyjęte` : t`Zaproszenie odrzucone`,
            }),
        },
      );
    }
  };

  const followButton = isFollowed ? (
    <Button
      variant="secondary"
      className="flex-1"
      disabled={isPending}
      onClick={() => unfollow.mutate(player.id)}
    >
      <Check aria-hidden />
      <Trans>Obserwujesz</Trans>
    </Button>
  ) : (
    <Button
      variant="outline"
      className="flex-1"
      disabled={isPending}
      onClick={() => follow.mutate(player.id)}
    >
      <Eye aria-hidden />
      <Trans>Obserwuj</Trans>
    </Button>
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        {relationship === "FRIEND" && (
          <Button
            variant="secondary"
            className="flex-1"
            disabled={isPending}
            onClick={() => setConfirming("remove")}
          >
            <UserRoundCheck aria-hidden />
            <Trans>Znajomi</Trans>
          </Button>
        )}
        {relationship === "FRIEND_REQUEST_RECEIVED" && (
          <>
            <Button
              variant="ghost"
              className="flex-1"
              disabled={isPending || !receivedId}
              onClick={() => answer(false)}
            >
              <Trans>Odrzuć</Trans>
            </Button>
            <Button
              variant="secondary"
              className="flex-1"
              disabled={isPending || !receivedId}
              onClick={() => answer(true)}
            >
              <UserRoundPlus aria-hidden />
              <Trans>Przyjmij do znajomych</Trans>
            </Button>
          </>
        )}
        {relationship === "FRIEND_REQUEST_SENT" && (
          <Button
            variant="outline"
            className="flex-1"
            disabled={isPending || !sentId}
            onClick={() => setConfirming("cancel")}
          >
            <Clock aria-hidden />
            <Trans>Zaproszenie wysłane</Trans>
          </Button>
        )}
        {relationship === "NONE" && (
          <Button
            variant="outline"
            className="flex-1"
            disabled={isPending}
            onClick={() =>
              send.mutate(player.id, {
                onSuccess: () =>
                  showToast({ tone: "success", title: t`Zaproszenie do znajomych wysłane` }),
              })
            }
          >
            <UserRoundPlus aria-hidden />
            <Trans>Dodaj do znajomych</Trans>
          </Button>
        )}
        {(relationship === "NONE" || relationship === "FRIEND_REQUEST_SENT") && followButton}
      </div>
      {failure && <p className="text-body-sm text-error-text">{failure}</p>}
      {confirming === "remove" && (
        <ConfirmSheet
          title={t`Usunąć ze znajomych?`}
          confirmLabel={t`Usuń`}
          isPending={remove.isPending}
          failure={failure}
          onConfirm={() =>
            remove.mutate(player.id, {
              onSuccess: () => {
                showToast({ tone: "success", title: t`Usunięto ze znajomych` });
                setConfirming(null);
              },
            })
          }
          onClose={() => setConfirming(null)}
        />
      )}
      {confirming === "cancel" && sentId && (
        <ConfirmSheet
          title={t`Cofnąć zaproszenie do znajomych?`}
          confirmLabel={t`Cofnij zaproszenie`}
          isPending={cancel.isPending}
          failure={failure}
          onConfirm={() =>
            cancel.mutate(sentId, {
              onSuccess: () => {
                showToast({ tone: "success", title: t`Zaproszenie cofnięte` });
                setConfirming(null);
              },
            })
          }
          onClose={() => setConfirming(null)}
        />
      )}
    </div>
  );
};
