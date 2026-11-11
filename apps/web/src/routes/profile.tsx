import { createFileRoute } from "@tanstack/react-router";

import { myProfileQuery } from "@/api/profile/queries";
import { EditProfilePage } from "@/modules/profile/pages/edit-profile-page";
import { requireOnboarding, requireSession } from "@/shared/session/guards";

const ProfileRoute = () => <EditProfilePage playerId={Route.useRouteContext().playerId} />;

export const Route = createFileRoute("/profile")({
  beforeLoad: async ({ context }) => {
    const session = await requireSession(context.queryClient);
    await requireOnboarding(context.queryClient, session.user.id);
    return { playerId: session.user.id };
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(myProfileQuery(context.playerId)),
  component: ProfileRoute,
});
