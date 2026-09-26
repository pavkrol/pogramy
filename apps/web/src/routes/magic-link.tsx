import { createFileRoute } from "@tanstack/react-router";

import { MagicLinkPage } from "@/pages/magic-link/magic-link-page";
import { redirectIfSignedIn } from "@/shared/auth/guards";

export const Route = createFileRoute("/magic-link")({
  beforeLoad: ({ context }) => redirectIfSignedIn(context.queryClient),
  component: MagicLinkPage,
});
