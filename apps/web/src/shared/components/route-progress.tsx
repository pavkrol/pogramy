import { t } from "@lingui/core/macro";
import { useRouterState } from "@tanstack/react-router";

// Design system RouteProgress (D-089): the previous screen stays while the next one loads.
export const RouteProgress = () => {
  const isLoading = useRouterState({ select: (state) => state.status === "pending" });
  if (!isLoading) {
    return null;
  }
  return (
    <div
      role="progressbar"
      aria-label={t`Wczytywanie`}
      className="fixed inset-x-0 top-0 z-50 h-0.75"
    >
      <span className="block h-full animate-route-progress rounded-r-full bg-primary motion-reduce:w-2/3 motion-reduce:animate-none" />
    </div>
  );
};
