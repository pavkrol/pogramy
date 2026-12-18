import { Trans } from "@lingui/react/macro";
import { Construction } from "lucide-react";

import { TextLink } from "@/shared/components/text-link";
import { cn } from "@/shared/lib/utils";

// D-106: shown before signing in while the app is in development.
export const DevelopmentBanner = ({ className }: { className?: string }) => (
  <div
    className={cn(
      "flex items-start gap-2.5 bg-warning-subtle px-5 py-3 text-body-sm font-semibold text-warning-text lg:items-center lg:justify-center lg:px-10",
      className,
    )}
  >
    <Construction className="mt-0.5 size-4.5 shrink-0 lg:mt-0" aria-hidden />
    <p>
      <Trans>
        Aplikacja jest w trakcie rozwoju, a wszystkie dane w niej są testowe. Możesz ją wypróbować
        na koncie demonstracyjnym.
      </Trans>{" "}
      <TextLink to="/privacy" tone="inherit" className="whitespace-nowrap">
        <Trans>Polityka prywatności</Trans>
      </TextLink>
    </p>
  </div>
);
