import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { WelcomePage } from "@/modules/auth/pages/welcome-page";
import { SchedulePage } from "@/modules/schedule/pages/schedule-page";
import { MAX_WEEKS_AHEAD } from "@/modules/schedule/schedule";
import { availabilityQuery } from "@/shared/availability/availability-query";
import { loadSession, requireOnboarding } from "@/shared/session/guards";
import { sessionQuery } from "@/shared/session/session";

const IndexRoute = () => {
  const { data: session } = useQuery(sessionQuery);
  const { week } = Route.useSearch();
  return session ? <SchedulePage playerId={session.user.id} offset={week ?? 0} /> : <WelcomePage />;
};

export const Route = createFileRoute("/")({
  // D-069: ?week=1…8 shows a later week; anything else falls back to the current one.
  validateSearch: (search: Record<string, unknown>): { week?: number } => {
    const week = Number(search.week);
    return Number.isInteger(week) && week > 0 && week <= MAX_WEEKS_AHEAD ? { week } : {};
  },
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
