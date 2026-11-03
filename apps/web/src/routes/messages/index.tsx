import { createFileRoute } from "@tanstack/react-router";

import { MessagesPage } from "@/modules/messages/pages/messages-page";
import { requireOnboarding, requireSession } from "@/shared/session/guards";

const MessagesRoute = () => <MessagesPage viewerId={Route.useRouteContext().viewerId} />;

export const Route = createFileRoute("/messages/")({
  beforeLoad: async ({ context }) => {
    const session = await requireSession(context.queryClient);
    await requireOnboarding(context.queryClient, session.user.id);
    return { viewerId: session.user.id };
  },
  component: MessagesRoute,
});
