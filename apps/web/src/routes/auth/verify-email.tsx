import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { Screen } from "@/components/screen";

import { TokenVerification } from "../-components/token-verification";

const VerifyEmail = () => {
  const { token } = Route.useSearch();
  return (
    <Screen title="Potwierdzenie e-maila">
      <TokenVerification
        kind="email"
        token={token}
        successMessage="Adres e-mail jest potwierdzony."
      />
    </Screen>
  );
};

export const Route = createFileRoute("/auth/verify-email")({
  validateSearch: z.object({ token: z.string().catch("") }),
  component: VerifyEmail,
});
