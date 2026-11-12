import { createFileRoute } from "@tanstack/react-router";

import { notificationSettingsQuery } from "@/api/notifications/queries";
import { SettingsPage } from "@/modules/settings/pages/settings-page";
import { requireOnboarding, requireSession } from "@/shared/session/guards";

const SettingsRoute = () => <SettingsPage playerId={Route.useRouteContext().playerId} />;

export const Route = createFileRoute("/settings")({
  beforeLoad: async ({ context }) => {
    const session = await requireSession(context.queryClient);
    await requireOnboarding(context.queryClient, session.user.id);
    return { playerId: session.user.id };
  },
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(notificationSettingsQuery(context.playerId)),
  component: SettingsRoute,
});
