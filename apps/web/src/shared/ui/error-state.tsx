import { Trans } from "@lingui/react/macro";
import { CloudOff, LoaderCircle, RefreshCw } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
  isRetrying?: boolean;
  className?: string;
}

// Design system ErrorState (D-089): a part of the screen that could not load, in place of its content.
export const ErrorState = ({
  message,
  onRetry,
  isRetrying = false,
  className,
}: ErrorStateProps) => (
  <div role="alert" className={cn("flex flex-col items-center gap-3 text-center", className)}>
    <span
      aria-hidden
      className="flex size-12 items-center justify-center rounded-full bg-selected text-muted-foreground"
    >
      <CloudOff className="size-5.5" />
    </span>
    <p className="text-body-lg">{message}</p>
    <Button variant="secondary" disabled={isRetrying} onClick={onRetry}>
      {isRetrying ? (
        <LoaderCircle className="animate-spin" aria-hidden />
      ) : (
        <RefreshCw aria-hidden />
      )}
      <Trans>Spróbuj ponownie</Trans>
    </Button>
  </div>
);
