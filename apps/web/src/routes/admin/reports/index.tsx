import { createFileRoute } from "@tanstack/react-router";

import { parseAdminSearch } from "@/modules/admin/lib/search-params";
import { REPORT_SORTS } from "@/modules/admin/lib/sorts";
import { ReportsPage, type ReportsSearch } from "@/modules/admin/pages/reports-page";

const ReportsRoute = () => {
  const navigate = Route.useNavigate();
  return (
    <ReportsPage
      viewerId={Route.useRouteContext().viewerId}
      params={Route.useSearch()}
      onParamsChange={(search: ReportsSearch) => void navigate({ search, replace: true })}
    />
  );
};

export const Route = createFileRoute("/admin/reports/")({
  validateSearch: (search: Record<string, unknown>): ReportsSearch =>
    parseAdminSearch(search, ["OPEN", "CONFIRMED", "REJECTED", "ALL"] as const, REPORT_SORTS),
  component: ReportsRoute,
});
