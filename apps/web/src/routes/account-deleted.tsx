import { createFileRoute } from "@tanstack/react-router";

import { AccountDeletedPage } from "@/modules/system/pages/account-deleted-page";

export const Route = createFileRoute("/account-deleted")({
  component: AccountDeletedPage,
});
