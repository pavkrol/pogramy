import { cn } from "@/shared/lib/utils";

interface NewDotProps {
  label: string;
  className?: string;
}

// Design system FloatingTabBar: a warning dot when something is new (D-078, D-079).
export const NewDot = ({ label, className }: NewDotProps) => (
  <span
    role="img"
    aria-label={label}
    className={cn("size-2.5 shrink-0 rounded-full bg-warning", className)}
  />
);
