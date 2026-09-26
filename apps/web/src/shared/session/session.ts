import { type QueryClient, queryOptions } from "@tanstack/react-query";

import { authClient } from "@/shared/session/auth-client";

export const sessionQuery = queryOptions({
  queryKey: ["session"],
  queryFn: async () => {
    const { data } = await authClient.getSession();
    return data;
  },
});

// "all": route guards read the session without observing it, so it must refetch even when inactive.
export const refreshSession = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: sessionQuery.queryKey, refetchType: "all" });
