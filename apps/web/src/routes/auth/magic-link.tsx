import { createFileRoute } from "@tanstack/react-router";

import { MagicLinkCallbackPage } from "@/pages/magic-link-callback/magic-link-callback-page";
import { tokenSearchSchema } from "@/shared/auth/schemas";

const MagicLinkCallbackRoute = () => <MagicLinkCallbackPage token={Route.useSearch().token} />;

export const Route = createFileRoute("/auth/magic-link")({
  validateSearch: tokenSearchSchema,
  component: MagicLinkCallbackRoute,
});
