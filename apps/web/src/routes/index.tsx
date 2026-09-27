import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { WelcomePage } from "@/modules/auth/pages/welcome-page";
import { WeekPage } from "@/modules/week/pages/week-page";
import { loadSession } from "@/shared/session/guards";
import { sessionQuery } from "@/shared/session/session";

const IndexRoute = () => (useQuery(sessionQuery).data ? <WeekPage /> : <WelcomePage />);

export const Route = createFileRoute("/")({
  beforeLoad: ({ context }) => loadSession(context.queryClient),
  component: IndexRoute,
});
