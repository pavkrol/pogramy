import { createFileRoute } from "@tanstack/react-router";

import { parseAdminSearch } from "@/modules/admin/lib/search-params";
import { ContentPage, type ContentSearch } from "@/modules/admin/pages/content-page";

const ContentRoute = () => {
  const navigate = Route.useNavigate();
  return (
    <ContentPage
      viewerId={Route.useRouteContext().viewerId}
      params={Route.useSearch()}
      onParamsChange={(search: ContentSearch) => void navigate({ search, replace: true })}
    />
  );
};

export const Route = createFileRoute("/admin/content")({
  validateSearch: (search: Record<string, unknown>): ContentSearch =>
    parseAdminSearch(search, ["TO_REVIEW", "REJECTED_BY_MODEL", "APPROVED_BY_MODEL"] as const),
  component: ContentRoute,
});
