import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { Image, type ImageName } from "@/shared/components/image";
import { StatusIcon } from "@/shared/components/status-icon";

import { AuthHeader } from "./auth-header";

type AuthResultVisual =
  | { illustration: Extract<ImageName, "confirmed" | "linkSent"> }
  | { icon: LucideIcon; tone: ComponentProps<typeof StatusIcon>["tone"] };

type AuthResultProps = AuthResultVisual & {
  title: string;
  description: ReactNode;
  children?: ReactNode;
};

export const AuthResult = ({ title, description, children, ...visual }: AuthResultProps) => (
  <div className="flex flex-col gap-5">
    {"illustration" in visual ? (
      <Image name={visual.illustration} className="size-36" />
    ) : (
      <StatusIcon icon={visual.icon} tone={visual.tone} />
    )}
    <AuthHeader title={title} description={description} />
    {children}
  </div>
);
