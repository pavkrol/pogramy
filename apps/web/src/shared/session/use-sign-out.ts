import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { authClient } from "./auth-client";
import { unwrap } from "./auth-request";
import { clearAccountData, refreshSession } from "./session";

// Cleared after leaving the screen, so the screen does not refetch its data without a session.
export const useSignOutToStart = (beforeSignOut?: () => void) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const signOut = useMutation({
    mutationFn: () => unwrap(authClient.signOut()),
    onSuccess: async () => {
      await refreshSession(queryClient);
      await navigate({ to: "/" });
      clearAccountData(queryClient);
    },
  });
  return () => {
    beforeSignOut?.();
    signOut.mutate();
  };
};
