import emptyWeek from "@pogramy/assets/images/E1.svg";
import emptyWeekDark from "@pogramy/assets/images/E1-dark.svg";
import noInvitations from "@pogramy/assets/images/E2.svg";
import noInvitationsDark from "@pogramy/assets/images/E2-dark.svg";
import noMessages from "@pogramy/assets/images/E3.svg";
import noNotifications from "@pogramy/assets/images/E4.svg";
import noMatches from "@pogramy/assets/images/E5.svg";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

export type Illustration =
  "emptyWeek" | "noInvitations" | "noMessages" | "noNotifications" | "noMatches";

const ILLUSTRATIONS: Record<Illustration, { light: string; dark?: string; isWide?: boolean }> = {
  emptyWeek: { light: emptyWeek, dark: emptyWeekDark, isWide: true },
  noInvitations: { light: noInvitations, dark: noInvitationsDark },
  noMessages: { light: noMessages },
  noNotifications: { light: noNotifications },
  noMatches: { light: noMatches },
};

interface EmptyStateProps {
  illustration: Illustration;
  title?: string;
  children: ReactNode;
  className?: string;
}

// D-098
export const EmptyState = ({ illustration, title, children, className }: EmptyStateProps) => {
  const { light, dark, isWide = false } = ILLUSTRATIONS[illustration];
  const size = isWide ? "w-70 lg:w-80" : "w-42 lg:w-50";
  return (
    <div className={cn("flex flex-col items-center gap-3 py-4 text-center", className)}>
      <img src={light} alt="" className={cn(size, dark && "dark:hidden")} />
      {dark && <img src={dark} alt="" className={cn(size, "hidden dark:block")} />}
      <div className="flex flex-col gap-1">
        {title && <strong className="text-title-3">{title}</strong>}
        <p
          className={cn("text-muted-foreground", isWide ? "text-body-sm font-medium" : "text-body")}
        >
          {children}
        </p>
      </div>
    </div>
  );
};
