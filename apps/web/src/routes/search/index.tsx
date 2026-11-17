import { createFileRoute } from "@tanstack/react-router";

import { availabilityQuery } from "@/api/availability/queries";
import { clubsQuery } from "@/api/clubs/queries";
import { SearchPage } from "@/modules/search/pages/search-page";

const SearchRoute = () => <SearchPage playerId={Route.useRouteContext().playerId} />;

export const Route = createFileRoute("/search/")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(availabilityQuery(context.playerId)),
      context.queryClient.ensureQueryData(clubsQuery),
    ]),
  component: SearchRoute,
});
