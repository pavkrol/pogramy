import { createFileRoute } from "@tanstack/react-router";

import { SignInPage } from "@/pages/sign-in/sign-in-page";
import { redirectIfSignedIn } from "@/shared/auth/guards";

export const Route = createFileRoute("/sign-in")({
  beforeLoad: ({ context }) => redirectIfSignedIn(context.queryClient),
  component: SignInPage,
});
