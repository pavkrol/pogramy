import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { availabilityQuery } from "@/api/availability/queries";
import { WelcomePage } from "@/modules/auth/pages/welcome-page";
import { StartPage } from "@/modules/schedule/pages/start-page";
import { loadSession, requireOnboarding } from "@/shared/session/guards";
import { sessionQuery } from "@/shared/session/session";

const IndexRoute = () => {
  const { data: session } = useQuery(sessionQuery);
  return session ? <StartPage playerId={session.user.id} /> : <WelcomePage />;
};

export const Route = createFileRoute("/")({
  beforeLoad: async ({ context }) => {
    const session = await loadSession(context.queryClient);
    if (session) {
      await requireOnboarding(context.queryClient, session.user.id);
    }
    return { playerId: session?.user.id };
  },
  loader: ({ context }) =>
    context.playerId
      ? context.queryClient.ensureQueryData(availabilityQuery(context.playerId))
      : undefined,
  component: IndexRoute,
});
