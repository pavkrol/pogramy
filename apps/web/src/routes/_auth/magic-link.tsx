import { createFileRoute } from "@tanstack/react-router";

import { MagicLinkPage } from "@/modules/auth/pages/magic-link-page";
import { redirectIfSignedIn } from "@/shared/session/guards";

export const Route = createFileRoute("/_auth/magic-link")({
  beforeLoad: ({ context }) => redirectIfSignedIn(context.queryClient),
  component: MagicLinkPage,
});
