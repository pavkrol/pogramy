import { Toast } from "@base-ui/react/toast";
import { t } from "@lingui/core/macro";
import { CircleCheck, CircleX, X } from "lucide-react";

import { toastManager } from "@/shared/lib/toasts";

const ToastList = () => {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      className="group flex items-start gap-3 rounded-md border py-3 pr-1.5 pl-3.5 shadow-float transition duration-200 ease-out data-ending-style:opacity-0 data-starting-style:translate-y-2 data-starting-style:opacity-0 motion-reduce:data-starting-style:translate-y-0 data-[type=error]:border-error-border data-[type=error]:bg-error-subtle data-[type=error]:text-error-text data-[type=success]:border-success-border data-[type=success]:bg-success-subtle data-[type=success]:text-success-text"
    >
      {toast.type === "error" ? (
        <CircleX aria-hidden className="mt-0.5 size-5 shrink-0" />
      ) : (
        <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-px">
        <Toast.Title className="text-body font-bold" />
        <Toast.Description className="text-body-sm text-foreground" />
      </div>
      <Toast.Close
        aria-label={t`Zamknij`}
        className="-my-2.5 flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X aria-hidden className="size-5" />
      </Toast.Close>
    </Toast.Root>
  ));
};

// Design system: above the floating navigation on phones and tablets, bottom right on desktop.
export const Toaster = () => (
  <Toast.Provider toastManager={toastManager} limit={3}>
    <Toast.Portal>
      <Toast.Viewport className="fixed inset-x-4 bottom-27 z-60 mx-auto flex max-w-105 flex-col gap-2 outline-none lg:inset-x-auto lg:right-6 lg:bottom-6 lg:w-95">
        <ToastList />
      </Toast.Viewport>
    </Toast.Portal>
  </Toast.Provider>
);
