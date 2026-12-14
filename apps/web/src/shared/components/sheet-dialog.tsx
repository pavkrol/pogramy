import { Dialog } from "@base-ui/react/dialog";
import { Drawer } from "@base-ui/react/drawer";
import { t } from "@lingui/core/macro";
import { ChevronLeft, X } from "lucide-react";
import type { ReactNode } from "react";

import { useIsDesktop } from "@/shared/hooks/use-media-query";
import { Button } from "@/shared/ui/button";

interface SheetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  // A second step inside the sheet shows a back arrow before the title.
  onBack?: () => void;
  children: ReactNode;
}

const closeButton = () => (
  <Button variant="ghost" size="icon" aria-label={t`Zamknij`} className="-mt-1 -mr-2.5" />
);

// D-063: a bottom sheet on phones and tablets, a centred dialog on desktop.
export const SheetDialog = ({
  open,
  onOpenChange,
  title,
  description,
  onBack,
  children,
}: SheetDialogProps) =>
  useIsDesktop() ? (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Viewport className="fixed inset-0 z-50 flex items-center justify-center p-8">
          <Dialog.Popup className="flex max-h-full w-115 flex-col gap-5 rounded-xl bg-background py-7 shadow-float outline-none">
            <div className="flex items-start justify-between gap-3 px-7">
              {onBack && (
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t`Wróć`}
                  className="-mt-1 -ml-2.5"
                  onClick={onBack}
                >
                  <ChevronLeft className="size-5.5" aria-hidden />
                </Button>
              )}
              <div className="mr-auto flex flex-col gap-0.5">
                <Dialog.Title className="text-title-2">{title}</Dialog.Title>
                {description && (
                  <Dialog.Description className="text-body-sm font-semibold text-muted-foreground">
                    {description}
                  </Dialog.Description>
                )}
              </div>
              <Dialog.Close render={closeButton()}>
                <X className="size-5.5" aria-hidden />
              </Dialog.Close>
            </div>
            <div className="min-h-0 overflow-y-auto px-7">{children}</div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  ) : (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.VirtualKeyboardProvider>
        <Drawer.Portal>
          <Drawer.Backdrop className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0" />
          <Drawer.Viewport className="fixed inset-0 z-50 flex flex-col justify-end pt-6">
            <Drawer.Popup
              data-base-ui-swipe-ignore
              className="mx-auto flex min-h-0 w-full max-w-150 flex-col rounded-t-xl bg-background shadow-float outline-none transition-transform duration-300 ease-out data-ending-style:translate-y-full data-starting-style:translate-y-full"
            >
              <div className="flex items-start justify-between gap-3 px-5 pt-5">
                {onBack && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t`Wróć`}
                    className="-mt-1 -ml-2.5"
                    onClick={onBack}
                  >
                    <ChevronLeft className="size-5.5" aria-hidden />
                  </Button>
                )}
                <div className="mr-auto flex flex-col gap-0.5">
                  <Drawer.Title className="text-title-2">{title}</Drawer.Title>
                  {description && (
                    <Drawer.Description className="text-body-sm font-semibold text-muted-foreground">
                      {description}
                    </Drawer.Description>
                  )}
                </div>
                <Drawer.Close render={closeButton()}>
                  <X className="size-5.5" aria-hidden />
                </Drawer.Close>
              </div>
              <Drawer.Content className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-5 pb-8">
                {children}
              </Drawer.Content>
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.VirtualKeyboardProvider>
    </Drawer.Root>
  );
