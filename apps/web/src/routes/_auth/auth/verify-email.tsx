import { createFileRoute } from "@tanstack/react-router";

import { VerifyEmailPage } from "@/modules/auth/pages/verify-email-page";
import { tokenSearchSchema } from "@/modules/auth/schemas";

const VerifyEmailRoute = () => <VerifyEmailPage token={Route.useSearch().token} />;

export const Route = createFileRoute("/_auth/auth/verify-email")({
  validateSearch: tokenSearchSchema,
  component: VerifyEmailRoute,
});
