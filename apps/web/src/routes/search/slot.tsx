import { createFileRoute } from "@tanstack/react-router";

import { availabilityQuery } from "@/api/availability/queries";
import { parseSlotSearchParams, type SlotSearchParams } from "@/modules/search/lib/slot-search";
import { SlotSearchPage } from "@/modules/search/pages/slot-search-page";

const SlotSearchRoute = () => {
  const navigate = Route.useNavigate();
  return (
    <SlotSearchPage
      playerId={Route.useRouteContext().playerId}
      params={Route.useSearch()}
      onParamsChange={(search: SlotSearchParams, isNewSearch = false) =>
        void navigate({ search, replace: !isNewSearch })
      }
    />
  );
};

export const Route = createFileRoute("/search/slot")({
  validateSearch: parseSlotSearchParams,
  loader: ({ context }) => context.queryClient.ensureQueryData(availabilityQuery(context.playerId)),
  component: SlotSearchRoute,
});
