import { useMutation, useQueryClient } from "@tanstack/react-query";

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
