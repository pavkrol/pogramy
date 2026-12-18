import { createFileRoute } from "@tanstack/react-router";

import { PrivacyPage } from "@/modules/system/pages/privacy-page";

// Public: linked before signing in and from the demo account.
export const Route = createFileRoute("/privacy")({
  component: PrivacyPage,
});
