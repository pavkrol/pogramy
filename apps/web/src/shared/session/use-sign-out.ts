import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { authClient } from "./auth-client";
import { unwrap } from "./auth-request";
import { refreshSession } from "./session";

export const useSignOut = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(authClient.signOut()),
    onSuccess: () => refreshSession(queryClient),
  });
};

export const useSignOutToStart = (beforeSignOut?: () => void) => {
  const signOut = useSignOut();
  const navigate = useNavigate();
  return () => {
    beforeSignOut?.();
    signOut.mutate(undefined, { onSuccess: () => void navigate({ to: "/" }) });
  };
};
