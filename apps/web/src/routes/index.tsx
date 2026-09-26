import { createFileRoute } from "@tanstack/react-router";

import { HomePage } from "@/pages/home/home-page";
import { requireSession } from "@/shared/auth/guards";

export const Route = createFileRoute("/")({
  beforeLoad: ({ context }) => requireSession(context.queryClient),
  component: HomePage,
});
