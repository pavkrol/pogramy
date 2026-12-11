import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";

import { FAILURE, inlineFailure } from "@/api/errors";
import { useCancelFriendRequest, useRespondToFriendRequest } from "@/api/relationships/mutations";
import { showToast } from "@/shared/lib/toasts";
import { Button } from "@/shared/ui/button";

const REQUEST_ERRORS = {
  get NOT_FOUND() {
    return t`To zaproszenie jest już nieaktualne.`;
  },
};

export const AnswerFriendRequest = ({ requestId }: { requestId: string }) => {
  const respond = useRespondToFriendRequest();
  const failure = inlineFailure(respond.error, FAILURE.relationship, REQUEST_ERRORS);
  const answer = (accept: boolean) =>
    respond.mutate(
      { id: requestId, accept },
      {
        onSuccess: () =>
          showToast({
            tone: "success",
            title: accept ? t`Zaproszenie przyjęte` : t`Zaproszenie odrzucone`,
          }),
      },
    );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Button
          variant="ghost"
          className="flex-1"
          disabled={respond.isPending}
          onClick={() => answer(false)}
        >
          <Trans>Odrzuć</Trans>
        </Button>
        <Button className="flex-1" disabled={respond.isPending} onClick={() => answer(true)}>
          <Trans>Przyjmij</Trans>
        </Button>
      </div>
      {failure && <p className="text-body-sm text-error-text">{failure}</p>}
    </div>
  );
};

export const CancelFriendRequest = ({ requestId }: { requestId: string }) => {
  const cancel = useCancelFriendRequest();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={cancel.isPending}
      onClick={() =>
        cancel.mutate(requestId, {
          onSuccess: () => showToast({ tone: "success", title: t`Zaproszenie cofnięte` }),
        })
      }
    >
      <Trans>Cofnij</Trans>
    </Button>
  );
};
