import { createFileRoute } from "@tanstack/react-router";

import { SignInPage } from "@/modules/auth/pages/sign-in-page";
import { redirectIfSignedIn } from "@/shared/session/guards";

export const Route = createFileRoute("/_auth/sign-in")({
  beforeLoad: ({ context }) => redirectIfSignedIn(context.queryClient),
  component: SignInPage,
});
