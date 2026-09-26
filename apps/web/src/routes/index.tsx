import { createFileRoute } from "@tanstack/react-router";

import { WeekPage } from "@/modules/week/pages/week-page";
import { requireSession } from "@/shared/session/guards";

export const Route = createFileRoute("/")({
  beforeLoad: ({ context }) => requireSession(context.queryClient),
  component: WeekPage,
});
