import { createFileRoute } from "@tanstack/react-router";

import { tokenSearchSchema } from "@/modules/auth/lib/schemas";
import { ResetPasswordPage } from "@/modules/auth/pages/reset-password-page";

const ResetPasswordRoute = () => <ResetPasswordPage token={Route.useSearch().token} />;

export const Route = createFileRoute("/_auth/auth/reset-password")({
  validateSearch: tokenSearchSchema,
  component: ResetPasswordRoute,
});
