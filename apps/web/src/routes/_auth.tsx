import { createFileRoute, Outlet } from "@tanstack/react-router";

import { AuthLayout } from "@/modules/auth/components/auth-layout";

const AuthLayoutRoute = () => (
  <AuthLayout>
    <Outlet />
  </AuthLayout>
);

// Pathless: sign-in, sign-up and email-link screens share the welcome background.
export const Route = createFileRoute("/_auth")({ component: AuthLayoutRoute });
