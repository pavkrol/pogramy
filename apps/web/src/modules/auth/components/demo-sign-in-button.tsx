import { Trans } from "@lingui/react/macro";
import { Play } from "lucide-react";

import { useDemoSignIn } from "@/shared/session/use-demo-sign-in";
import { Button } from "@/shared/ui/button";

export const DemoSignInButton = () => {
  const demoSignIn = useDemoSignIn();
  return (
    <Button
      variant="secondary"
      size="lg"
      disabled={demoSignIn.isPending}
      onClick={() => demoSignIn.mutate()}
    >
      <Play className="size-4.5" aria-hidden />
      <Trans>Wypróbuj konto demo</Trans>
    </Button>
  );
};
