import {
  MarkNotificationsReadDocument,
  SetNotificationEnabledDocument,
} from "@pogramy/graphql-client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { graphqlRequest } from "../client";
import { type NotificationSetting, notificationSettingsQuery } from "./queries";

// Without ids every notification is marked; the dot at „Powiadomienia” comes from `me`.
export const useMarkNotificationsRead = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids?: string[]) => graphqlRequest(MarkNotificationsReadDocument, { ids }),
    onSuccess: () =>
      Promise.all(
        [["notifications"], ["me"]].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      ),
  });
};

// ACC-08: the switch moves at once and goes back if the API refuses.
export const useSetNotificationEnabled = (playerId: string) => {
  const queryClient = useQueryClient();
  const { queryKey } = notificationSettingsQuery(playerId);
  return useMutation({
    mutationFn: async ({ type, enabled }: NotificationSetting) =>
      (await graphqlRequest(SetNotificationEnabledDocument, { type, enabled }))
        .setNotificationEnabled,
    onMutate: async (changed) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (settings) =>
        settings?.map((setting) => (setting.type === changed.type ? changed : setting)),
      );
      return { previous };
    },
    onError: (_error, _changed, context) => queryClient.setQueryData(queryKey, context?.previous),
    onSuccess: (settings) => queryClient.setQueryData(queryKey, settings),
  });
};
