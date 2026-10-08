import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";

import { ErrorPage } from "@/modules/system/pages/error-page";
import { NotFoundPage } from "@/modules/system/pages/not-found-page";

// iOS 26 Safari colours its bottom bar from a fixed element 8px above the edge (html colours the top).
const RootLayout = () => (
  <>
    <Outlet />
    <div
      aria-hidden
      className="safari-bottom-tint fixed inset-x-0 bottom-0 z-50 h-3 bg-bg-gradient-bottom opacity-10"
    />
  </>
);

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
  errorComponent: ErrorPage,
  notFoundComponent: NotFoundPage,
});
