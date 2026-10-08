import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { WelcomePage } from "@/modules/auth/pages/welcome-page";
import { WeekPage } from "@/modules/week/pages/week-page";
import { loadSession, requireOnboarding } from "@/shared/session/guards";
import { sessionQuery } from "@/shared/session/session";

const IndexRoute = () => (useQuery(sessionQuery).data ? <WeekPage /> : <WelcomePage />);

export const Route = createFileRoute("/")({
  beforeLoad: async ({ context }) => {
    const session = await loadSession(context.queryClient);
    if (session) {
      await requireOnboarding(context.queryClient, session.user.id);
    }
  },
  component: IndexRoute,
});
