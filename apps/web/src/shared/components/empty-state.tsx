import type { ReactNode } from "react";

import { Image, type ImageName } from "@/shared/components/image";
import { cn } from "@/shared/lib/utils";

type EmptyIllustration = Extract<
  ImageName,
  | "emptyWeek"
  | "noInvitations"
  | "noMessages"
  | "noNotifications"
  | "noMatches"
  | "pickDay"
  | "clubs"
>;

const DEFAULT_LOOK = { container: "gap-3", image: "w-42 lg:w-50", text: "text-body" };
const SEARCH_TEXT = "text-body-lg font-medium";

const LOOKS: Record<EmptyIllustration, typeof DEFAULT_LOOK> = {
  emptyWeek: { container: "gap-3", image: "w-70 lg:w-80", text: "text-body-sm font-medium" },
  noInvitations: DEFAULT_LOOK,
  noMessages: DEFAULT_LOOK,
  noNotifications: DEFAULT_LOOK,
  noMatches: { ...DEFAULT_LOOK, container: "gap-6", text: SEARCH_TEXT },
  pickDay: { container: "gap-6", image: "w-52", text: SEARCH_TEXT },
  clubs: { container: "gap-6", image: "w-full max-w-88", text: SEARCH_TEXT },
};

interface EmptyStateProps {
  illustration: EmptyIllustration;
  title?: string;
  children: ReactNode;
  className?: string;
}

// D-098
export const EmptyState = ({ illustration, title, children, className }: EmptyStateProps) => {
  const look = LOOKS[illustration];
  return (
    <div className={cn("flex flex-col items-center py-4 text-center", look.container, className)}>
      <Image name={illustration} className={look.image} />
      <div className="flex flex-col gap-1">
        {title && <strong className="text-title-3">{title}</strong>}
        <p className={cn("text-muted-foreground", look.text)}>{children}</p>
      </div>
    </div>
  );
};
