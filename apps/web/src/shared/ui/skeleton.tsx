import { cn } from "@/shared/lib/utils";

// Design system Skeleton (D-089): the shape of content that is still loading.
export const Skeleton = ({ className }: { className?: string }) => (
  <span
    aria-hidden
    className={cn(
      "block animate-pulse rounded-full bg-skeleton motion-reduce:animate-none",
      className,
    )}
  />
);
