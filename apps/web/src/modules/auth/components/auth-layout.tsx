import { Drawer } from "@base-ui/react/drawer";
import { Trans } from "@lingui/react/macro";
import { useLingui } from "@lingui/react/macro";
import { useNavigate } from "@tanstack/react-router";
import { X } from "lucide-react";
import { type ReactNode, useState } from "react";

import { Image } from "@/shared/components/image";
import { LanguageToggle } from "@/shared/components/language-toggle";
import { ThemeToggle } from "@/shared/components/theme-toggle";
import { Wordmark } from "@/shared/components/wordmark";
import { useIsDesktop } from "@/shared/hooks/use-media-query";
import { env } from "@/shared/lib/env";
import { Button } from "@/shared/ui/button";

import { AUTH_TITLE_ID, HEADLINE, type Invite, PITCH } from "../constants";
import { DevelopmentBanner } from "./development-banner";
import { WelcomeScreen } from "./welcome-screen";

interface LayoutProps {
  children: ReactNode;
  invite?: Invite;
}

const DesktopLayout = ({ children, invite }: LayoutProps) => {
  const { i18n } = useLingui();
  return (
    <div className="flex min-h-dvh flex-col">
      {env.VITE_DEMO_ENABLED && <DevelopmentBanner />}
      <div className="flex flex-1 flex-col px-10 pt-7.5 pb-12 xl:px-22">
        <header className="flex items-center justify-between">
          <Wordmark />
          <div className="-mr-3 flex items-center">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </header>
        <div className="flex flex-1 items-center justify-between gap-12 py-10">
          <div className="flex max-w-130 min-w-0 flex-1 flex-col gap-9">
            <div className="flex flex-col gap-3.5">
              <p className="text-display">{invite?.headline ?? i18n._(HEADLINE)}</p>
              <p className="max-w-115 text-body-lg font-medium text-muted-foreground">
                {i18n._(PITCH)}
              </p>
            </div>
            {invite && <div className="max-w-110">{invite.card}</div>}
            <Image name="welcome" className="w-full max-w-110" />
          </div>
          <main className="w-115 shrink-0 rounded-xl bg-card p-10 shadow-float">{children}</main>
        </div>
        <footer className="text-caption text-muted-foreground">
          <Trans>pogramy.app</Trans>
        </footer>
      </div>
    </div>
  );
};

// Closing (button, backdrop, Esc) animates the sheet out, then returns to the welcome screen.
const MobileSheet = ({ children, invite }: LayoutProps) => {
  const { t } = useLingui();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(true);

  return (
    <>
      <WelcomeScreen invite={invite} />
      <Drawer.Root
        open={isOpen}
        onOpenChange={setIsOpen}
        onOpenChangeComplete={(isOpen) => {
          if (!isOpen) {
            void navigate({ to: "/" });
          }
        }}
      >
        <Drawer.VirtualKeyboardProvider>
          <Drawer.Portal>
            <Drawer.Backdrop className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0" />
            <Drawer.Viewport className="fixed inset-0 flex flex-col pt-6">
              <Drawer.Popup
                aria-labelledby={AUTH_TITLE_ID}
                data-base-ui-swipe-ignore
                className="flex min-h-0 flex-1 flex-col rounded-t-xl bg-background shadow-float outline-none transition-transform duration-300 ease-out data-ending-style:translate-y-full data-starting-style:translate-y-full"
              >
                <div className="flex justify-end px-3 pt-3">
                  <Drawer.Close
                    render={<Button variant="ghost" size="icon" aria-label={t`Zamknij`} />}
                  >
                    <X className="size-5" />
                  </Drawer.Close>
                </div>
                <Drawer.Content className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-10">
                  {children}
                </Drawer.Content>
              </Drawer.Popup>
            </Drawer.Viewport>
          </Drawer.Portal>
        </Drawer.VirtualKeyboardProvider>
      </Drawer.Root>
    </>
  );
};

export const AuthLayout = ({ children, invite }: LayoutProps) =>
  useIsDesktop() ? (
    <DesktopLayout invite={invite}>{children}</DesktopLayout>
  ) : (
    <MobileSheet invite={invite}>{children}</MobileSheet>
  );
