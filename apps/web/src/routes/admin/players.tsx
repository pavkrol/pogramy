import { createFileRoute } from "@tanstack/react-router";

import { parseAdminSearch } from "@/modules/admin/lib/search-params";
import { PLAYER_SORTS } from "@/modules/admin/lib/sorts";
import { PlayersPage, type PlayersSearch } from "@/modules/admin/pages/players-page";

const PlayersRoute = () => {
  const navigate = Route.useNavigate();
  return (
    <PlayersPage
      viewerId={Route.useRouteContext().viewerId}
      params={Route.useSearch()}
      onParamsChange={(search: PlayersSearch) => void navigate({ search, replace: true })}
    />
  );
};

export const Route = createFileRoute("/admin/players")({
  validateSearch: (search: Record<string, unknown>): PlayersSearch =>
    parseAdminSearch(search, ["ACTIVE", "SUSPENDED", "DELETED", "ALL"] as const, PLAYER_SORTS),
  component: PlayersRoute,
});
