import { createFileRoute } from "@tanstack/react-router";

import { FriendsPage, type FriendsTab } from "@/modules/relationships/pages/friends-page";
import { requireOnboarding, requireSession } from "@/shared/session/guards";

const TABS: readonly FriendsTab[] = ["friends", "following", "followers"];

const isFriendsTab = (value: unknown): value is FriendsTab => TABS.some((tab) => tab === value);

const FriendsRoute = () => {
  const navigate = Route.useNavigate();
  return (
    <FriendsPage
      viewerId={Route.useRouteContext().playerId}
      tab={Route.useSearch().tab ?? "friends"}
      onTabChange={(tab) =>
        void navigate({ search: { tab: tab === "friends" ? undefined : tab }, replace: true })
      }
    />
  );
};

export const Route = createFileRoute("/friends")({
  validateSearch: (search: Record<string, unknown>): { tab?: FriendsTab } => ({
    tab: isFriendsTab(search.tab) && search.tab !== "friends" ? search.tab : undefined,
  }),
  beforeLoad: async ({ context }) => {
    const session = await requireSession(context.queryClient);
    await requireOnboarding(context.queryClient, session.user.id);
    return { playerId: session.user.id };
  },
  component: FriendsRoute,
});
