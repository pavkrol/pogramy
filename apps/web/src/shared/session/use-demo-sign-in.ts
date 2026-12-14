import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { writeStored } from "@/shared/lib/browser-storage";
import { env } from "@/shared/lib/env";

import { AuthRequestError } from "./auth-request";
import { refreshSession } from "./session";

export const DEMO_WELCOME_KEY = "demoWelcome";

// D-106: the API signs in with the demo account's password, which the web app never sees.
export const useDemoSignIn = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: async () => {
      const response = await fetch(`${env.VITE_API_URL}/api/demo/session`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) {
        throw new AuthRequestError(undefined, response.status);
      }
    },
    onSuccess: async () => {
      writeStored("session", DEMO_WELCOME_KEY, "1");
      await refreshSession(queryClient);
      await navigate({ to: "/" });
    },
  });
};
