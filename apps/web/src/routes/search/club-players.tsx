import { createFileRoute } from "@tanstack/react-router";

import { availabilityQuery } from "@/api/availability/queries";
import {
  parsePlayerFilterParams,
  type PlayerFilterParams,
} from "@/modules/search/lib/player-filters";
import { ClubPlayersPage } from "@/modules/search/pages/club-players-page";

const ClubPlayersRoute = () => {
  const navigate = Route.useNavigate();
  return (
    <ClubPlayersPage
      playerId={Route.useRouteContext().playerId}
      params={Route.useSearch()}
      onParamsChange={(search: PlayerFilterParams, isNewSearch = false) =>
        void navigate({ search, replace: !isNewSearch })
      }
    />
  );
};

export const Route = createFileRoute("/search/club-players")({
  validateSearch: parsePlayerFilterParams,
  loader: ({ context }) => context.queryClient.ensureQueryData(availabilityQuery(context.playerId)),
  component: ClubPlayersRoute,
});
