// D-087: a description, admin note or message to the reporter, readable at a glance.
export const TextBlock = ({ label, children }: { label: string; children: string }) => (
  <div className="flex flex-col gap-1.5 rounded-md bg-selected p-3.5">
    <span className="text-caption font-bold text-muted-foreground">{label}</span>
    <p className="text-body whitespace-pre-line">{children}</p>
  </div>
);
