import { createFileRoute } from "@tanstack/react-router";

import { tokenSearchSchema } from "@/modules/auth/lib/schemas";
import { MagicLinkCallbackPage } from "@/modules/auth/pages/magic-link-callback-page";

const MagicLinkCallbackRoute = () => <MagicLinkCallbackPage token={Route.useSearch().token} />;

export const Route = createFileRoute("/_auth/auth/magic-link")({
  validateSearch: tokenSearchSchema,
  component: MagicLinkCallbackRoute,
});
