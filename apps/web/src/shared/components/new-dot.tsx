import { cn } from "@/shared/lib/utils";

// Design system FloatingTabBar: a warning dot when a received invitation is new (D-078).
export const NewDot = ({ className }: { className?: string }) => (
  <span
    role="img"
    aria-label="Nowe zaproszenia"
    className={cn("size-2.5 shrink-0 rounded-full bg-warning", className)}
  />
);
