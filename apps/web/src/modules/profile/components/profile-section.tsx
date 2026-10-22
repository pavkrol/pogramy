import type { ReactNode } from "react";

export const ProfileSection = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="flex flex-col rounded-lg bg-card px-4.5 pt-4.5 pb-2 shadow-card">
    <h2 className="mb-1.5 text-title-3">{title}</h2>
    {children}
  </section>
);

// A label on the left and its value on the right, rows separated by a line.
export const ValueRow = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="flex justify-between gap-4 border-t border-border py-3 text-body">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="text-right font-bold">{value}</dd>
  </div>
);
