import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { useLingui } from "@lingui/react/macro";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, Navigate, useNavigate } from "@tanstack/react-router";
import { CircleX, UserRoundPlus } from "lucide-react";
import { useEffect } from "react";

import { useAcceptReferralAsFriend } from "@/api/referrals/mutations";
import { type ReferralCreator, referralPreviewQuery } from "@/api/referrals/queries";
import { ReferralCreatorCard } from "@/shared/components/referral-creator-card";
import { StatusIcon } from "@/shared/components/status-icon";
import { StatusScreen } from "@/shared/components/status-screen";
import { useIsDesktop } from "@/shared/hooks/use-media-query";
import { forgetReferral, rememberReferral } from "@/shared/lib/referral";
import { showToast } from "@/shared/lib/toasts";
import { Button, buttonVariants } from "@/shared/ui/button";

import { AuthLayout } from "../components/auth-layout";
import { WelcomeScreen } from "../components/welcome-screen";
import type { Invite } from "../constants";
import { SignUpPage } from "./sign-up-page";

const InvalidLink = () => {
  useEffect(forgetReferral, []);
  return (
    <StatusScreen
      visual={<StatusIcon icon={CircleX} tone="error" />}
      title={t`Link jest nieważny`}
      description={t`Poproś o nowy link osobę, która Cię zaprosiła.`}
      action={
        <Link to="/" className={buttonVariants({ size: "lg" })}>
          <Trans>Przejdź na stronę główną</Trans>
        </Link>
      }
    />
  );
};

// REF-03, D-103: remembered until the new player is in, then asked about once.
const SignedOutInvite = ({ token, creator }: { token: string; creator: ReferralCreator }) => {
  const { t } = useLingui();
  const name = creator.displayName;
  useEffect(() => rememberReferral(token), [token]);
  const invite: Invite = {
    headline: t`${name} zaprasza Cię do wspólnej gry.`,
    card: <ReferralCreatorCard creator={creator} />,
  };
  return useIsDesktop() ? (
    <AuthLayout invite={invite}>
      <SignUpPage />
    </AuthLayout>
  ) : (
    <WelcomeScreen invite={invite} />
  );
};

// REF-04, D-023: friends, a sent request and the player's own link need no question.
const AskToAddFriend = ({ token, creator }: { token: string; creator: ReferralCreator }) => {
  const navigate = useNavigate();
  const accept = useAcceptReferralAsFriend();
  const finish = () => {
    forgetReferral();
    void navigate({ to: "/" });
  };

  const isAsked =
    creator.relationship === "NONE" || creator.relationship === "FRIEND_REQUEST_RECEIVED";
  useEffect(() => {
    if (!isAsked) {
      forgetReferral();
    }
  }, [isAsked]);

  if (!isAsked) {
    return <Navigate to="/" replace />;
  }
  return (
    <StatusScreen
      title={t`Dodać do znajomych?`}
      isCentered
      action={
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
                  finish();
                },
              })
            }
          >
            <UserRoundPlus className="size-4.5" aria-hidden />
            <Trans>Dodaj do znajomych</Trans>
          </Button>
          <Button variant="ghost" size="lg" onClick={finish}>
            <Trans>Pomiń</Trans>
          </Button>
        </div>
      }
    >
      <ReferralCreatorCard creator={creator} />
    </StatusScreen>
  );
};

interface InvitePageProps {
  token: string;
  isSignedIn: boolean;
}

// REF-03, REF-04: the same message for an unknown, replaced or inactive link (SR-PRIV-04).
export const InvitePage = ({ token, isSignedIn }: InvitePageProps) => {
  const { data: referral } = useSuspenseQuery(referralPreviewQuery(token, isSignedIn));
  if (!referral.valid || !referral.creator) {
    return <InvalidLink />;
  }
  return isSignedIn ? (
    <AskToAddFriend token={token} creator={referral.creator} />
  ) : (
    <SignedOutInvite token={token} creator={referral.creator} />
  );
};
