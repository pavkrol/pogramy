import { type Locale, type MeQuery, SetLocaleDocument } from "@pogramy/graphql-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

// D-104: emails follow the language chosen in the app.
export const useSetLocale = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (locale: Locale) => graphqlRequest(SetLocaleDocument, { locale }),
    // Here, not in mutate(): the language change remounts the screen that called it.
    onSuccess: ({ setLocale }) => {
      queryClient.setQueriesData<MeQuery["me"]>({ queryKey: ["me"] }, (me) =>
        me ? { ...me, locale: setLocale.locale } : me,
      );
    },
  });
};
