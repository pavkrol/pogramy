import { createFileRoute, notFound } from "@tanstack/react-router";

import { isNotFound } from "@/api/errors";
import { conversationQuery } from "@/api/messages/queries";
import { MessagesPage } from "@/modules/messages/pages/messages-page";
import { requireOnboarding, requireSession } from "@/shared/session/guards";

const ConversationRoute = () => (
  <MessagesPage viewerId={Route.useRouteContext().viewerId} playerId={Route.useParams().playerId} />
);

export const Route = createFileRoute("/messages/$playerId")({
  beforeLoad: async ({ context }) => {
    const session = await requireSession(context.queryClient);
    await requireOnboarding(context.queryClient, session.user.id);
    return { viewerId: session.user.id };
  },
  loader: ({ context, params }) =>
    context.queryClient
      .ensureInfiniteQueryData(conversationQuery(params.playerId))
      .catch((error: unknown) => {
        if (isNotFound(error)) {
          throw notFound();
        }
        throw error;
      }),
  component: ConversationRoute,
});
