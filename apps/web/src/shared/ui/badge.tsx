import type { ReactNode } from "react";

// Design system Badge, the status tones as they are needed; „Nowe” uses info (D-078).
export const Badge = ({ children }: { children: ReactNode }) => (
  <span className="inline-flex h-5.5 items-center rounded-full border border-info-border bg-info-subtle px-2 text-caption font-bold text-info-text">
    {children}
  </span>
);
