import { createFileRoute } from "@tanstack/react-router";

import { VerifyEmailPage } from "@/pages/verify-email/verify-email-page";
import { tokenSearchSchema } from "@/shared/auth/schemas";

const VerifyEmailRoute = () => <VerifyEmailPage token={Route.useSearch().token} />;

export const Route = createFileRoute("/auth/verify-email")({
  validateSearch: tokenSearchSchema,
  component: VerifyEmailRoute,
});
