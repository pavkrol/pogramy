import type { ReactNode } from "react";

import { Wordmark } from "@/shared/components/wordmark";

interface StatusScreenProps {
  visual: ReactNode;
  title: string;
  description: string;
  children?: ReactNode;
  action?: ReactNode;
}

export const StatusScreen = ({
  visual,
  title,
  description,
  children,
  action,
}: StatusScreenProps) => (
  <div className="flex min-h-dvh flex-col px-5 pt-14 pb-8 lg:px-22 lg:pt-10 lg:pb-10">
    <Wordmark />
    <main className="flex flex-1 flex-col justify-between gap-10 pt-40 lg:items-center lg:justify-center lg:pt-0">
      <div className="flex w-full flex-col gap-5 lg:max-w-110">
        {visual}
        <div className="flex flex-col gap-2">
          <h1 className="text-title-1">{title}</h1>
          <p className="text-muted-foreground">{description}</p>
        </div>
        {children}
      </div>
      {action !== undefined && (
        <div className="w-full lg:max-w-110">
          <div className="lg:w-70">{action}</div>
        </div>
      )}
    </main>
    <span className="hidden text-caption text-muted-foreground lg:block">pogramy.app</span>
  </div>
);
