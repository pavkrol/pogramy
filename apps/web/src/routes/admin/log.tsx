import { createFileRoute } from "@tanstack/react-router";

import { parseAdminSearch } from "@/modules/admin/lib/search-params";
import { LOG_SORTS } from "@/modules/admin/lib/sorts";
import { LogPage, type LogSearch } from "@/modules/admin/pages/log-page";

const LogRoute = () => {
  const navigate = Route.useNavigate();
  return (
    <LogPage
      viewerId={Route.useRouteContext().viewerId}
      params={Route.useSearch()}
      onParamsChange={(search: LogSearch) => void navigate({ search, replace: true })}
    />
  );
};

export const Route = createFileRoute("/admin/log")({
  validateSearch: (search: Record<string, unknown>): LogSearch =>
    parseAdminSearch(search, [], LOG_SORTS),
  component: LogRoute,
});
