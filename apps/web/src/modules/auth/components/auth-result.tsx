import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { StatusIcon } from "@/shared/components/status-icon";

import { AuthHeader } from "./auth-header";

interface AuthResultProps {
  icon: LucideIcon;
  tone: ComponentProps<typeof StatusIcon>["tone"];
  title: string;
  description: ReactNode;
  children?: ReactNode;
}

export const AuthResult = ({ icon, tone, title, description, children }: AuthResultProps) => (
  <div className="flex flex-col gap-5">
    <StatusIcon icon={icon} tone={tone} />
    <AuthHeader title={title} description={description} />
    {children}
  </div>
);
