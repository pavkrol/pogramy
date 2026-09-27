import { cn } from "@/shared/lib/utils";

export const Wordmark = ({ className }: { className?: string }) => (
  <span className={cn("text-title-2 tracking-tight", className)}>Pogramy</span>
);
