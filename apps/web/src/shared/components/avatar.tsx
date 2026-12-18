import { useImageLoad } from "@/shared/hooks/use-image-load";
import { cn } from "@/shared/lib/utils";
import { Skeleton } from "@/shared/ui/skeleton";

const Silhouette = () => (
  <svg viewBox="0 0 40 40" fill="currentColor" className="size-full">
    <circle cx="20" cy="16" r="7" />
    <path d="M6 40c0-8.3 6.3-14 14-14s14 5.7 14 14z" />
  </svg>
);

// D-108: the approved photo when there is one, a neutral figure otherwise or when it fails to load.
export const Avatar = ({ src, className }: { src?: string | null; className?: string }) => {
  const { isLoaded, hasFailed, ref, onLoad, onError } = useImageLoad(src);
  return (
    <span
      aria-hidden
      className={cn(
        "relative flex shrink-0 overflow-hidden rounded-full bg-secondary text-secondary-foreground",
        className,
      )}
    >
      {src && !hasFailed ? (
        <>
          {!isLoaded && <Skeleton className="absolute inset-0 size-full" />}
          <img
            ref={ref}
            src={src}
            alt=""
            onLoad={onLoad}
            onError={onError}
            className={cn(
              "size-full object-cover transition-opacity duration-200 motion-reduce:transition-none",
              !isLoaded && "opacity-0",
            )}
          />
        </>
      ) : (
        <Silhouette />
      )}
    </span>
  );
};
