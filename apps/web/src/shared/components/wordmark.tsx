import { t } from "@lingui/core/macro";
import logo from "@pogramy/assets/images/pogramy-logo.svg";
import logoDark from "@pogramy/assets/images/pogramy-logo-dark.svg";

import { cn } from "@/shared/lib/utils";

export const Wordmark = ({ className }: { className?: string }) => (
  <span className={cn("flex", className)}>
    <img src={logo} alt={t`Pogramy`} className="h-7 w-auto dark:hidden" />
    <img src={logoDark} alt={t`Pogramy`} className="hidden h-7 w-auto dark:block" />
  </span>
);
