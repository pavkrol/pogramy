import { t } from "@lingui/core/macro";
import { Fragment } from "react";

import { cn } from "@/shared/lib/utils";
import { Skeleton } from "@/shared/ui/skeleton";

const ROWS = ["first", "second", "third", "fourth", "fifth"];

const BUBBLES = [
  { key: "first", className: "h-16 w-65", isMine: false },
  { key: "second", className: "h-12 w-45", isMine: false },
  { key: "third", className: "h-16 w-75", isMine: true },
  { key: "fourth", className: "h-12 w-55", isMine: false },
  { key: "fifth", className: "h-16 w-40", isMine: true },
];

export const ConversationListSkeleton = () => (
  <div
    role="status"
    aria-label={t`Wczytywanie`}
    className="flex flex-col overflow-hidden rounded-lg bg-card shadow-card"
  >
    {ROWS.map((key, index) => (
      <Fragment key={key}>
        {index > 0 && <span aria-hidden className="ml-18 h-px bg-border" />}
        <div className="flex items-center gap-3 px-4 py-3.5">
          <Skeleton className="size-11" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-3 w-3/4" />
          </div>
        </div>
      </Fragment>
    ))}
  </div>
);

export const ConversationPaneSkeleton = () => (
  <div
    role="status"
    aria-label={t`Wczytywanie rozmowy`}
    className="flex max-w-160 min-w-0 flex-1 flex-col justify-end gap-2.5 pb-28"
  >
    {BUBBLES.map(({ key, className, isMine }) => (
      <Skeleton
        key={key}
        className={cn("max-w-4/5 rounded-lg", className, isMine && "self-end bg-secondary")}
      />
    ))}
  </div>
);
