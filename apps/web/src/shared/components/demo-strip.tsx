import { Trans, useLingui } from "@lingui/react/macro";
import { X } from "lucide-react";
import { useState } from "react";

import { readStored, writeStored } from "@/shared/lib/browser-storage";
import { Button } from "@/shared/ui/button";

const CLOSED_KEY = "demoStripClosed";

// D-106: on every screen of the demo account until the visitor closes it.
export const DemoStrip = () => {
  const { t } = useLingui();
  const [isClosed, setIsClosed] = useState(() => readStored("local", CLOSED_KEY) === "1");
  if (isClosed) {
    return null;
  }
  const closeStrip = () => {
    writeStored("local", CLOSED_KEY, "1");
    setIsClosed(true);
  };
  return (
    <div className="mb-6 flex items-center justify-between gap-3 rounded-lg bg-warning-subtle py-1 pr-2 pl-4 text-body-sm font-semibold text-warning-text lg:max-w-150">
      <p>
        <Trans>Konto demonstracyjne · dane wracają do stanu początkowego o północy</Trans>
      </p>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t`Zamknij`}
        className="shrink-0 text-warning-text"
        onClick={closeStrip}
      >
        <X className="size-5" aria-hidden />
      </Button>
    </div>
  );
};
