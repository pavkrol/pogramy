import { type QueryClient, queryOptions } from "@tanstack/react-query";

import { authClient } from "./auth-client";
import { AuthRequestError } from "./auth-request";

export const sessionQuery = queryOptions({
  queryKey: ["session"],
  queryFn: async () => {
    // A failed check is an error, not "signed out": the router shows the error screen.
    const { data, error } = await authClient.getSession();
    if (error) {
      throw new AuthRequestError(error.code, error.status);
    }
    return data;
  },
});

// "all": route guards read the session without observing it, so it must refetch even when inactive.
export const refreshSession = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({ queryKey: sessionQuery.queryKey, refetchType: "all" });

const KEPT_QUERIES = new Set([sessionQuery.queryKey[0], "verify"]);

// SR-AUTH-21: many query keys have no player id, so nothing cached may reach the next account.
export const clearAccountData = (queryClient: QueryClient) =>
  queryClient.removeQueries({
    predicate: ({ queryKey: [first] }) => typeof first !== "string" || !KEPT_QUERIES.has(first),
  });

export const resetSession = (queryClient: QueryClient) => {
  clearAccountData(queryClient);
  return refreshSession(queryClient);
};
