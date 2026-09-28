import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";

import { ErrorPage } from "@/modules/system/pages/error-page";
import { NotFoundPage } from "@/modules/system/pages/not-found-page";

// iOS 26 Safari tints its bars from solid fixed elements at the screen edges, not from gradients.
const RootLayout = () => (
  <>
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 -z-1 h-1 bg-bg-gradient-top"
    />
    <Outlet />
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 bottom-0 -z-1 h-[3px] bg-bg-gradient-bottom"
    />
  </>
);

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
  errorComponent: ErrorPage,
  notFoundComponent: NotFoundPage,
});
