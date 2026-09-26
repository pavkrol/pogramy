import { createFileRoute } from "@tanstack/react-router";

import { ResetPasswordPage } from "@/pages/reset-password/reset-password-page";
import { tokenSearchSchema } from "@/shared/auth/schemas";

const ResetPasswordRoute = () => <ResetPasswordPage token={Route.useSearch().token} />;

export const Route = createFileRoute("/auth/reset-password")({
  validateSearch: tokenSearchSchema,
  component: ResetPasswordRoute,
});
