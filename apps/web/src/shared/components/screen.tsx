import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

interface ScreenProps {
  title: string;
  children: ReactNode;
  className?: string;
}

export const Screen = ({ title, children, className }: ScreenProps) => (
  <div className="min-h-dvh bg-linear-to-b from-bg-gradient-top via-bg-gradient-mid via-55% to-bg-gradient-bottom">
    <main
      className={cn("mx-auto flex w-full max-w-120 flex-col gap-6 px-5 pt-14 pb-10", className)}
    >
      <h1 className="text-title-1">{title}</h1>
      {children}
    </main>
  </div>
);
