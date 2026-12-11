import type { QueryClient } from "@tanstack/react-query";
import { notFound, redirect } from "@tanstack/react-router";

import { meQuery } from "@/api/me/queries";
import { pendingReferral } from "@/shared/lib/referral";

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

// D-024: a signed-in player without a completed onboarding sees only the onboarding screen.
export const requireOnboarding = async (queryClient: QueryClient, playerId: string) => {
  const me = await queryClient.ensureQueryData(meQuery(playerId));
  if (!me.onboardingCompleted) {
    throw redirect({ to: "/onboarding" });
  }
  // REF-04, D-103: a link opened before signing in is asked about first.
  const token = pendingReferral();
  if (token) {
    throw redirect({ to: "/i/$token", params: { token } });
  }
};

// D-087: for anyone but an admin the panel does not exist; the API checks the role again.
export const requireAdmin = async (queryClient: QueryClient, playerId: string) => {
  const me = await queryClient.ensureQueryData(meQuery(playerId));
  if (me.role !== "ADMIN") {
    throw notFound();
  }
};

export const redirectIfSignedIn = async (queryClient: QueryClient) => {
  const session = await loadSession(queryClient);
  if (session) {
    throw redirect({ to: "/" });
  }
};
