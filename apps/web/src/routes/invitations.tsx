import { createFileRoute } from "@tanstack/react-router";

import { InvitationsPage, type InvitationsTab } from "@/modules/invitations/pages/invitations-page";
import { requireOnboarding, requireSession } from "@/shared/session/guards";

const InvitationsRoute = () => {
  const navigate = Route.useNavigate();
  return (
    <InvitationsPage
      viewerId={Route.useRouteContext().playerId}
      tab={Route.useSearch().tab ?? "received"}
      onTabChange={(tab: InvitationsTab) =>
        void navigate({ search: { tab: tab === "received" ? undefined : tab }, replace: true })
      }
    />
  );
};

export const Route = createFileRoute("/invitations")({
  validateSearch: (search: Record<string, unknown>): { tab?: InvitationsTab } => ({
    tab: search.tab === "sent" ? "sent" : undefined,
  }),
  beforeLoad: async ({ context }) => {
    const session = await requireSession(context.queryClient);
    await requireOnboarding(context.queryClient, session.user.id);
    return { playerId: session.user.id };
  },
  component: InvitationsRoute,
});
