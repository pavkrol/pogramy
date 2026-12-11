import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/shared/ui/button";

export const BackToSignIn = () => (
  <Link
    to="/sign-in"
    className="flex h-control-md items-center gap-1.5 self-start rounded-sm text-body-sm font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring"
  >
    <ArrowLeft className="size-4.5" aria-hidden />
    <Trans>Wróć do logowania</Trans>
  </Link>
);

export const AuthFooter = ({ children }: { children: ReactNode }) => (
  <p className="text-center text-body-sm font-medium text-muted-foreground">{children}</p>
);

export const OrDivider = () => (
  <div className="flex items-center gap-3 text-caption text-muted-foreground">
    <Trans>
      <span className="h-px flex-1 bg-border" />
      albo
      <span className="h-px flex-1 bg-border" />
    </Trans>
  </div>
);

// Shown but disabled until the providers are configured.
export const SocialSignIn = ({ short = false }: { short?: boolean }) => (
  <>
    <Button variant="outline" size="lg" disabled>
      {short ? "Google" : t`Kontynuuj z Google`}
    </Button>
    <Button variant="outline" size="lg" disabled>
      {short ? "Apple" : t`Kontynuuj z Apple`}
    </Button>
  </>
);
