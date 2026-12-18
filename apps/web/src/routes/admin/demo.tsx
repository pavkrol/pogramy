import { createFileRoute } from "@tanstack/react-router";

import { parseAdminSearch } from "@/modules/admin/lib/search-params";
import { DemoPage, type DemoSearch } from "@/modules/admin/pages/demo-page";

const DemoRoute = () => {
  const navigate = Route.useNavigate();
  return (
    <DemoPage
      viewerId={Route.useRouteContext().viewerId}
      params={Route.useSearch()}
      onParamsChange={(search: DemoSearch) => void navigate({ search, replace: true })}
    />
  );
};

export const Route = createFileRoute("/admin/demo")({
  validateSearch: (search: Record<string, unknown>): DemoSearch => parseAdminSearch(search),
  component: DemoRoute,
});
