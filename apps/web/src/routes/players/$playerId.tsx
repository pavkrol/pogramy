import { createFileRoute, notFound } from "@tanstack/react-router";

import { availabilityQuery } from "@/api/availability/queries";
import { isNotFound } from "@/api/errors";
import { playerQuery } from "@/api/players/queries";
import { ProfilePage } from "@/modules/profile/pages/profile-page";
import { requireOnboarding, requireSession } from "@/shared/session/guards";

const ProfileRoute = () => (
  <ProfilePage
    viewerId={Route.useRouteContext().viewerId}
    playerId={Route.useParams().playerId}
    date={Route.useSearch().date}
  />
);

export const Route = createFileRoute("/players/$playerId")({
  validateSearch: (search: Record<string, unknown>): { date?: string } => ({
    date:
      typeof search.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(search.date)
        ? search.date
        : undefined,
  }),
  beforeLoad: async ({ context }) => {
    const session = await requireSession(context.queryClient);
    await requireOnboarding(context.queryClient, session.user.id);
    return { viewerId: session.user.id };
  },
  loader: async ({ context, params }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(availabilityQuery(context.viewerId)),
      context.queryClient.ensureQueryData(playerQuery(params.playerId)).catch((error: unknown) => {
        if (isNotFound(error)) {
          throw notFound();
        }
        throw error;
      }),
    ]);
  },
  component: ProfileRoute,
});
