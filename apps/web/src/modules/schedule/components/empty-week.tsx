import { Trans } from "@lingui/react/macro";

import { EmptyState } from "@/shared/components/empty-state";
import { TextLink } from "@/shared/components/text-link";

export const EmptyWeek = ({ className }: { className?: string }) => (
  <EmptyState illustration="emptyWeek" className={className}>
    <Trans>
      Brak wydarzeń w tym tygodniu.{" "}
      <TextLink to="/availability" className="font-bold">
        Ustaw dostępność
      </TextLink>
      , żeby inni mogli Cię znaleźć.
    </Trans>
  </EmptyState>
);
