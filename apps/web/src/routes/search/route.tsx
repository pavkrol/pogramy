import { createFileRoute } from "@tanstack/react-router";

import { requireOnboarding, requireSession } from "@/shared/session/guards";

export const Route = createFileRoute("/search")({
  beforeLoad: async ({ context }) => {
    const session = await requireSession(context.queryClient);
    await requireOnboarding(context.queryClient, session.user.id);
    return { playerId: session.user.id };
  },
});
