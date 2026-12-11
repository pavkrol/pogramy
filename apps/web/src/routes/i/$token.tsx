import { createFileRoute, redirect } from "@tanstack/react-router";

import { meQuery } from "@/api/me/queries";
import { referralPreviewQuery } from "@/api/referrals/queries";
import { InvitePage } from "@/modules/auth/pages/invite-page";
import { rememberReferral } from "@/shared/lib/referral";
import { loadSession } from "@/shared/session/guards";

const InviteRoute = () => {
  const { token } = Route.useParams();
  return <InvitePage token={token} isSignedIn={Route.useRouteContext().isSignedIn} />;
};

// REF-03, REF-04: public; a signed-in player without onboarding is asked at its end.
export const Route = createFileRoute("/i/$token")({
  beforeLoad: async ({ context, params }) => {
    const session = await loadSession(context.queryClient);
    if (session) {
      const me = await context.queryClient.ensureQueryData(meQuery(session.user.id));
      if (!me.onboardingCompleted) {
        rememberReferral(params.token);
        throw redirect({ to: "/onboarding" });
      }
    }
    return { isSignedIn: session !== null };
  },
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(referralPreviewQuery(params.token, context.isSignedIn)),
  component: InviteRoute,
});
