import { t } from "@lingui/core/macro";

import { Skeleton } from "@/shared/ui/skeleton";

const DAYS = [
  { key: "first", hasCard: true },
  { key: "second", hasCard: false },
  { key: "third", hasCard: true },
  { key: "fourth", hasCard: false },
  { key: "fifth", hasCard: false },
  { key: "sixth", hasCard: false },
];

export const WeekSkeleton = () => (
  <ol role="status" aria-label={t`Wczytywanie`} className="flex flex-col gap-4.5">
    {DAYS.map(({ key, hasCard }) => (
      <li key={key} className="flex items-start gap-2">
        <span className="flex w-11 shrink-0 flex-col items-end gap-1.5">
          <Skeleton className="h-2.5 w-6" />
          <Skeleton className="h-4 w-5" />
        </span>
        <span className="flex w-4 shrink-0 justify-center pt-1.5">
          <Skeleton className="size-2.5" />
        </span>
        {hasCard ? (
          <div className="flex flex-1 flex-col gap-2.5 rounded-lg bg-card p-4 shadow-card">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-5.5 w-1/2" />
            <Skeleton className="h-3 w-2/5" />
          </div>
        ) : (
          <span className="flex-1 pt-1">
            <Skeleton className="h-2.5 w-2/5" />
          </span>
        )}
      </li>
    ))}
  </ol>
);
