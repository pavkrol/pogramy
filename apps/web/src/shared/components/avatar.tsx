import { cn } from "@/shared/lib/utils";

// D-108: the approved photo when there is one, a neutral figure otherwise.
export const Avatar = ({ src, className }: { src?: string | null; className?: string }) => (
  <span
    aria-hidden
    className={cn(
      "flex shrink-0 overflow-hidden rounded-full bg-secondary text-secondary-foreground",
      className,
    )}
  >
    {src ? (
      <img src={src} alt="" className="size-full object-cover" />
    ) : (
      <svg viewBox="0 0 40 40" fill="currentColor" className="size-full">
        <circle cx="20" cy="16" r="7" />
        <path d="M6 40c0-8.3 6.3-14 14-14s14 5.7 14 14z" />
      </svg>
    )}
  </span>
);
