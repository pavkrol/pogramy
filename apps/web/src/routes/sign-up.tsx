import { createFileRoute } from "@tanstack/react-router";

import { SignUpPage } from "@/pages/sign-up/sign-up-page";
import { redirectIfSignedIn } from "@/shared/auth/guards";

export const Route = createFileRoute("/sign-up")({
  beforeLoad: ({ context }) => redirectIfSignedIn(context.queryClient),
  component: SignUpPage,
});
