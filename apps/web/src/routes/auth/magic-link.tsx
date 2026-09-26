import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { Screen } from "@/components/screen";

import { TokenVerification } from "../-components/token-verification";

const MagicLinkCallback = () => {
  const { token } = Route.useSearch();
  return (
    <Screen title="Logowanie">
      <TokenVerification kind="magic-link" token={token} successMessage="Logowanie udane." />
    </Screen>
  );
};

export const Route = createFileRoute("/auth/magic-link")({
  validateSearch: z.object({ token: z.string().catch("") }),
  component: MagicLinkCallback,
});
