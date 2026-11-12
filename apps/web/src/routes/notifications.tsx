import { createFileRoute } from "@tanstack/react-router";

import { notificationsQuery } from "@/api/notifications/queries";
import { NotificationsPage } from "@/modules/notifications/pages/notifications-page";
import { requireOnboarding, requireSession } from "@/shared/session/guards";

const NotificationsRoute = () => <NotificationsPage playerId={Route.useRouteContext().playerId} />;

export const Route = createFileRoute("/notifications")({
  beforeLoad: async ({ context }) => {
    const session = await requireSession(context.queryClient);
    await requireOnboarding(context.queryClient, session.user.id);
    return { playerId: session.user.id };
  },
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(notificationsQuery(context.playerId)),
  component: NotificationsRoute,
});
