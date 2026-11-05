import type { ReactNode } from "react";

import { Alert, AlertTitle } from "@/shared/ui/alert";

// The sticky buttons at the bottom of a dialog, as in the other sheets of the app.
export const SheetFooter = ({ failure, children }: { failure?: string; children: ReactNode }) => (
  <div className="sticky bottom-0 -mx-7 flex flex-col gap-1 border-t border-border bg-background px-7 pt-3">
    {failure && (
      <Alert tone="error" className="mb-2">
        <AlertTitle>{failure}</AlertTitle>
      </Alert>
    )}
    {children}
  </div>
);
