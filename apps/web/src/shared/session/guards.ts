import type { QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";

import { sessionQuery } from "./session";

// Throws when the check fails (offline, server down): the router then shows the error screen.
export const loadSession = (queryClient: QueryClient) => queryClient.ensureQueryData(sessionQuery);

export const requireSession = async (queryClient: QueryClient) => {
  const session = await loadSession(queryClient);
  if (!session) {
    throw redirect({ to: "/sign-in" });
  }
  return session;
};

export const redirectIfSignedIn = async (queryClient: QueryClient) => {
  const session = await loadSession(queryClient);
  if (session) {
    throw redirect({ to: "/" });
  }
};
