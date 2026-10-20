import { createFileRoute } from "@tanstack/react-router";

import { tokenSearchSchema } from "@/modules/auth/lib/schemas";
import { VerifyEmailPage } from "@/modules/auth/pages/verify-email-page";

const VerifyEmailRoute = () => <VerifyEmailPage token={Route.useSearch().token} />;

export const Route = createFileRoute("/_auth/auth/verify-email")({
  validateSearch: tokenSearchSchema,
  component: VerifyEmailRoute,
});
