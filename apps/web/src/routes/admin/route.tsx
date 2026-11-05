import { createFileRoute } from "@tanstack/react-router";

import { requireAdmin, requireOnboarding, requireSession } from "@/shared/session/guards";

export const Route = createFileRoute("/admin")({
  beforeLoad: async ({ context }) => {
    const session = await requireSession(context.queryClient);
    await requireOnboarding(context.queryClient, session.user.id);
    await requireAdmin(context.queryClient, session.user.id);
    return { viewerId: session.user.id };
  },
});
