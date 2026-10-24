import { Toast } from "@base-ui/react/toast";

export type ToastTone = "success" | "error";

// One manager for the whole app, so toasts can be shown outside React (the query client).
export const toastManager = Toast.createToastManager();

export const showToast = ({
  tone,
  title,
  description,
}: {
  tone: ToastTone;
  title: string;
  description?: string;
}) =>
  toastManager.add({
    type: tone,
    title,
    description,
    timeout: tone === "error" ? 8000 : 5000,
    priority: tone === "error" ? "high" : "low",
  });
