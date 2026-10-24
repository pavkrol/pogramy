import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";

import { showToast } from "@/shared/lib/toasts";

import { classifyFailure, FAILURE_TOASTS, isUnhandledFailure } from "./failures";

// D-077: one place for failures no screen explains next to a form.
const reportFailure = (error: unknown) => {
  if (isUnhandledFailure(error)) {
    showToast({ tone: "error", ...FAILURE_TOASTS[classifyFailure(error).kind] });
  }
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
    // Offline, an action fails at once with „Brak internetu” instead of waiting to resend later.
    mutations: { networkMode: "always" },
  },
  queryCache: new QueryCache({
    // A first load that fails is shown by the screen (error page or list); a failed refresh keeps
    // the old data on screen, so only the toast tells about it.
    onError: (error, query) => {
      if (query.state.data !== undefined) {
        reportFailure(error);
      }
    },
  }),
  mutationCache: new MutationCache({ onError: reportFailure }),
});
