import {
  NotificationsDocument,
  NotificationSettingsDocument,
  type NotificationSettingsQuery,
  type NotificationsQuery,
} from "@pogramy/graphql-client";
import { queryOptions } from "@tanstack/react-query";

import { graphqlRequest } from "../client";

export type Notification = NotificationsQuery["notifications"][number];
export type NotificationSetting = NotificationSettingsQuery["me"]["notificationSettings"][number];

// D-096: the last 30 days, newest first.
export const notificationsQuery = (playerId: string) =>
  queryOptions({
    queryKey: ["notifications", playerId],
    queryFn: async () => (await graphqlRequest(NotificationsDocument)).notifications,
  });

// ACC-08
export const notificationSettingsQuery = (playerId: string) =>
  queryOptions({
    queryKey: ["notification-settings", playerId],
    queryFn: async () =>
      (await graphqlRequest(NotificationSettingsDocument)).me.notificationSettings,
  });
