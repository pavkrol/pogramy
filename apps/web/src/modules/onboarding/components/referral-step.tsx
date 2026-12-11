import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";
import { UserRoundPlus } from "lucide-react";
import { useEffect } from "react";

import { useAcceptReferralAsFriend } from "@/api/referrals/mutations";
import { referralPreviewQuery } from "@/api/referrals/queries";
import { ReferralCreatorCard } from "@/shared/components/referral-creator-card";
import { showToast } from "@/shared/lib/toasts";
import { Button } from "@/shared/ui/button";

interface ReferralStepProps {
  token: string;
  onDone: () => void;
}

// REF-03, D-014, D-103: after onboarding, before „Jesteś w grze!”; a request the creator accepts.
export const ReferralStep = ({ token, onDone }: ReferralStepProps) => {
  const preview = useQuery(referralPreviewQuery(token, true));
  const accept = useAcceptReferralAsFriend();
  const creator = preview.data?.creator;
  const isAsked =
    creator?.relationship === "NONE" || creator?.relationship === "FRIEND_REQUEST_RECEIVED";
  const isSkipped = preview.isError || (preview.data !== undefined && !isAsked);

  useEffect(() => {
    if (isSkipped) {
      onDone();
    }
  }, [isSkipped, onDone]);

  if (!creator || !isAsked) {
    return null;
  }
  return (
    <div className="flex flex-1 flex-col justify-between gap-6 md:justify-center md:gap-10 lg:gap-7">
      <div className="flex flex-col gap-5">
        <h1 className="text-title-1">
          <Trans>Dodać do znajomych?</Trans>
        </h1>
        <ReferralCreatorCard creator={creator} />
      </div>
      <div className="flex flex-col gap-2">
        <Button
          size="lg"
          disabled={accept.isPending}
          onClick={() =>
            accept.mutate(token, {
              onSuccess: (isSent) => {
                if (isSent) {
                  showToast({ tone: "success", title: t`Zaproszenie do znajomych wysłane` });
                }
                onDone();
              },
            })
          }
        >
          <UserRoundPlus className="size-4.5" aria-hidden />
          <Trans>Dodaj do znajomych</Trans>
        </Button>
        <Button variant="ghost" size="lg" onClick={onDone}>
          <Trans>Pomiń</Trans>
        </Button>
      </div>
    </div>
  );
};
