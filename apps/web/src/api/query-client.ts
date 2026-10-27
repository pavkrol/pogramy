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
    // A failed first load is shown by the screen; a failed refresh keeps old data, so it toasts.
    onError: (error, query) => {
      if (query.state.data !== undefined) {
        reportFailure(error);
      }
    },
  }),
  mutationCache: new MutationCache({ onError: reportFailure }),
});
