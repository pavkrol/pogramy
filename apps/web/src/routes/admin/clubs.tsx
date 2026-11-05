import { createFileRoute } from "@tanstack/react-router";

import { parseAdminSearch } from "@/modules/admin/lib/search-params";
import { CLUB_SORTS } from "@/modules/admin/lib/sorts";
import { ClubsPage, type ClubsSearch } from "@/modules/admin/pages/clubs-page";

const ClubsRoute = () => {
  const navigate = Route.useNavigate();
  return (
    <ClubsPage
      viewerId={Route.useRouteContext().viewerId}
      params={Route.useSearch()}
      onParamsChange={(search: ClubsSearch) => void navigate({ search, replace: true })}
    />
  );
};

export const Route = createFileRoute("/admin/clubs")({
  validateSearch: (search: Record<string, unknown>): ClubsSearch =>
    parseAdminSearch(search, [], CLUB_SORTS),
  component: ClubsRoute,
});
