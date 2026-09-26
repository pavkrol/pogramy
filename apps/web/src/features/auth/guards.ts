import type { QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";

import { sessionQuery } from "./session";

export const requireSession = async (queryClient: QueryClient) => {
  const session = await queryClient.ensureQueryData(sessionQuery);
  if (!session) throw redirect({ to: "/sign-in" });
  return session;
};

export const redirectIfSignedIn = async (queryClient: QueryClient) => {
  const session = await queryClient.ensureQueryData(sessionQuery);
  if (session) throw redirect({ to: "/" });
};
