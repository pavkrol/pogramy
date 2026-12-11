import { type Locale, SetLocaleDocument } from "@pogramy/graphql-client";
import { useMutation } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

// D-104: emails follow the language chosen in the app.
export const useSetLocale = () =>
  useMutation({
    mutationFn: (locale: Locale) => graphqlRequest(SetLocaleDocument, { locale }),
  });
