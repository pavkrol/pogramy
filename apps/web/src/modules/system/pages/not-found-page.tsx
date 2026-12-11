import { t } from "@lingui/core/macro";
import { Trans } from "@lingui/react/macro";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { StatusScreen } from "@/shared/components/status-screen";
import { buttonVariants } from "@/shared/ui/button";

const Row = ({ children }: { children: ReactNode }) => (
  <div className="flex items-center gap-4">
    <span className="size-2.5 shrink-0 rounded-full border-2 border-timeline-dot bg-background" />
    {children}
  </div>
);

const Illustration = () => (
  <div aria-hidden className="relative w-65 py-1">
    <span className="absolute inset-y-0 left-1 w-0.5 bg-timeline-axis" />
    <div className="relative flex flex-col gap-3.5">
      <Row>
        <span className="h-2.5 w-30 rounded-full bg-secondary" />
      </Row>
      <Row>
        <span className="flex h-control-lg items-center rounded-lg border-2 border-dashed border-pending-border px-4 text-title-2 text-muted-foreground">
          404
        </span>
      </Row>
      <Row>
        <span className="h-2.5 w-20 rounded-full bg-secondary" />
      </Row>
    </div>
  </div>
);

export const NotFoundPage = () => (
  <StatusScreen
    visual={<Illustration />}
    title={t`Nie ma takiej strony`}
    description={t`Adres jest błędny albo strona została usunięta. Wróć na stronę główną.`}
    action={
      <Link to="/" className={buttonVariants({ size: "lg" })}>
        <Trans>Przejdź do strony głównej</Trans>
      </Link>
    }
  />
);
