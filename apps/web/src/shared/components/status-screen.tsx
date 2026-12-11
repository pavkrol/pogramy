import { Trans } from "@lingui/react/macro";
import type { ReactNode } from "react";

import { Wordmark } from "@/shared/components/wordmark";
import { cn } from "@/shared/lib/utils";

interface StatusScreenProps {
  visual?: ReactNode;
  title: string;
  description?: string;
  children?: ReactNode;
  action?: ReactNode;
  // Desktop only: the title, content and action centred under each other (D-103).
  isCentered?: boolean;
}

export const StatusScreen = ({
  visual,
  title,
  description,
  children,
  action,
  isCentered = false,
}: StatusScreenProps) => (
  <div className="flex min-h-dvh flex-col px-5 pt-14 pb-8 lg:px-22 lg:pt-10 lg:pb-10">
    <Wordmark />
    <main className="flex flex-1 flex-col justify-between gap-10 pt-40 lg:items-center lg:justify-center lg:pt-0">
      <div
        className={cn(
          "flex w-full flex-col gap-5 lg:max-w-110",
          isCentered && "lg:items-center lg:text-center",
        )}
      >
        {visual}
        <div className="flex flex-col gap-2">
          <h1 className="text-title-1">{title}</h1>
          {description !== undefined && <p className="text-muted-foreground">{description}</p>}
        </div>
        {children}
      </div>
      {action !== undefined && (
        <div className={cn("w-full lg:max-w-110", isCentered && "lg:flex lg:justify-center")}>
          <div className="lg:w-70">{action}</div>
        </div>
      )}
    </main>
    <span className="hidden text-caption text-muted-foreground lg:block">
      <Trans>pogramy.app</Trans>
    </span>
  </div>
);
