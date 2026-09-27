import { createFileRoute } from "@tanstack/react-router";

import { ResetPasswordPage } from "@/modules/auth/pages/reset-password-page";
import { tokenSearchSchema } from "@/modules/auth/schemas";

const ResetPasswordRoute = () => <ResetPasswordPage token={Route.useSearch().token} />;

export const Route = createFileRoute("/_auth/auth/reset-password")({
  validateSearch: tokenSearchSchema,
  component: ResetPasswordRoute,
});
