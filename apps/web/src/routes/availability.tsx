import { createFileRoute } from "@tanstack/react-router";

import { availabilityQuery } from "@/api/availability/queries";
import { clubsQuery } from "@/api/clubs/queries";
import { AvailabilityPage } from "@/modules/availability/pages/availability-page";
import { requireOnboarding, requireSession } from "@/shared/session/guards";

const AvailabilityRoute = () => <AvailabilityPage playerId={Route.useRouteContext().playerId} />;

export const Route = createFileRoute("/availability")({
  beforeLoad: async ({ context }) => {
    const session = await requireSession(context.queryClient);
    await requireOnboarding(context.queryClient, session.user.id);
    return { playerId: session.user.id };
  },
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(availabilityQuery(context.playerId)),
      context.queryClient.ensureQueryData(clubsQuery),
    ]),
  component: AvailabilityRoute,
});
