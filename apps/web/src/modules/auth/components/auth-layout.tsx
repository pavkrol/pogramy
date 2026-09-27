import { Drawer } from "@base-ui/react/drawer";
import { useNavigate } from "@tanstack/react-router";
import { X } from "lucide-react";
import { type ReactNode, useState } from "react";

import { ThemeToggle } from "@/shared/components/theme-toggle";
import { Wordmark } from "@/shared/components/wordmark";
import { useIsDesktop } from "@/shared/hooks/use-media-query";
import { Button } from "@/shared/ui/button";

import { AUTH_TITLE_ID, HEADLINE, PITCH } from "../constants";
import { WeekPreview } from "./week-preview";
import { WelcomeScreen } from "./welcome-screen";

const DesktopLayout = ({ children }: { children: ReactNode }) => (
  <div className="flex min-h-dvh items-center justify-between gap-12 bg-app px-22">
    <div className="sticky top-0 flex h-dvh w-130 shrink-0 flex-col justify-between pt-10 pb-12">
      <header className="-mt-2.5 flex items-center justify-between">
        <Wordmark />
        <ThemeToggle />
      </header>
      <div className="flex flex-col gap-9">
        <div className="flex flex-col gap-3.5">
          <p className="text-display">{HEADLINE}</p>
          <p className="max-w-115 text-body-lg font-medium text-muted-foreground">{PITCH}</p>
        </div>
        <WeekPreview className="w-110" />
      </div>
      <span className="text-caption text-muted-foreground">pogramy.app</span>
    </div>
    <main className="my-10 w-115 shrink-0 rounded-xl bg-card p-10 shadow-float">{children}</main>
  </div>
);

// Closing (button, backdrop, Esc) animates the sheet out, then returns to the welcome screen.
const MobileSheet = ({ children }: { children: ReactNode }) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(true);

  return (
    <>
      <WelcomeScreen />
      <Drawer.Root
        open={open}
        onOpenChange={setOpen}
        onOpenChangeComplete={(isOpen) => {
          if (!isOpen) void navigate({ to: "/" });
        }}
      >
        <Drawer.VirtualKeyboardProvider>
          <Drawer.Portal>
            <Drawer.Backdrop className="fixed inset-0 bg-black/40 transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0" />
            <Drawer.Viewport className="fixed inset-0 flex flex-col pt-6">
              <Drawer.Popup
                aria-labelledby={AUTH_TITLE_ID}
                data-base-ui-swipe-ignore
                className="flex min-h-0 flex-1 flex-col rounded-t-xl bg-background shadow-float outline-none transition-transform duration-300 ease-out data-ending-style:translate-y-full data-starting-style:translate-y-full"
              >
                <div className="flex justify-end px-3 pt-3">
                  <Drawer.Close
                    render={<Button variant="ghost" size="icon" aria-label="Zamknij" />}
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

export const AuthLayout = ({ children }: { children: ReactNode }) =>
  useIsDesktop() ? (
    <DesktopLayout>{children}</DesktopLayout>
  ) : (
    <MobileSheet>{children}</MobileSheet>
  );
