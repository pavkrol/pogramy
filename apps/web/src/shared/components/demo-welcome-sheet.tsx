import { Trans, useLingui } from "@lingui/react/macro";
import { ExternalLink } from "lucide-react";
import { useState } from "react";

import { SheetDialog } from "@/shared/components/sheet-dialog";
import { readStored, removeStored } from "@/shared/lib/browser-storage";
import { DEMO_WELCOME_KEY } from "@/shared/session/use-demo-sign-in";
import { Button } from "@/shared/ui/button";

const README_URL = "https://github.com/pavkrol/pogramy#readme";

// D-106: once after „Wypróbuj konto demo”.
export const DemoWelcomeSheet = () => {
  const { t } = useLingui();
  const [isOpen, setIsOpen] = useState(() => readStored("session", DEMO_WELCOME_KEY) === "1");
  const changeOpen = (open: boolean) => {
    if (!open) {
      removeStored("session", DEMO_WELCOME_KEY);
    }
    setIsOpen(open);
  };
  return (
    <SheetDialog open={isOpen} onOpenChange={changeOpen} title={t`Konto demonstracyjne`}>
      <div className="flex flex-col gap-5">
        <p className="text-body">
          <Trans>
            To konto pokazuje, co już działa w Pogramy: wyszukiwanie graczy, zaproszenia do gry,
            rozmowy, znajomych i dostępność. Wszystko możesz klikać i zmieniać.
          </Trans>
        </p>
        <p className="text-body text-muted-foreground">
          <Trans>
            Dane są przykładowe. Codziennie o północy konto wraca do stanu początkowego.
          </Trans>
        </p>
        <a
          href={README_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 self-start rounded-sm text-body font-bold underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ExternalLink className="size-4" aria-hidden />
          <Trans>O projekcie na GitHubie</Trans>
        </a>
        <Button size="lg" onClick={() => changeOpen(false)}>
          <Trans>Zaczynam</Trans>
        </Button>
      </div>
    </SheetDialog>
  );
};
