import { createFileRoute, redirect } from "@tanstack/react-router";

import { clubsQuery } from "@/modules/onboarding/hooks";
import { OnboardingPage } from "@/modules/onboarding/pages/onboarding-page";
import { requireSession } from "@/shared/session/guards";
import { meQuery } from "@/shared/session/me";

const OnboardingRoute = () => <OnboardingPage playerId={Route.useRouteContext().playerId} />;

export const Route = createFileRoute("/onboarding")({
  beforeLoad: async ({ context }) => {
    const session = await requireSession(context.queryClient);
    const me = await context.queryClient.ensureQueryData(meQuery(session.user.id));
    if (me.onboardingCompleted) {
      throw redirect({ to: "/" });
    }
    return { playerId: session.user.id };
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(clubsQuery),
  component: OnboardingRoute,
});
