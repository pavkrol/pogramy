import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";

import { ErrorPage } from "@/modules/system/pages/error-page";
import { NotFoundPage } from "@/modules/system/pages/not-found-page";
import { Toaster } from "@/shared/ui/toast";

const RootLayout = () => (
  <>
    <Outlet />
    <Toaster />
  </>
);

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
  errorComponent: ErrorPage,
  notFoundComponent: NotFoundPage,
});
