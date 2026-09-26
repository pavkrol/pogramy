import { createFileRoute } from "@tanstack/react-router";

import { SignUpPage } from "@/modules/auth/pages/sign-up-page";
import { redirectIfSignedIn } from "@/shared/session/guards";

export const Route = createFileRoute("/sign-up")({
  beforeLoad: ({ context }) => redirectIfSignedIn(context.queryClient),
  component: SignUpPage,
});
