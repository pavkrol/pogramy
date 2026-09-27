import type { ReactNode } from "react";

import { AUTH_TITLE_ID } from "../constants";

export const AuthHeader = ({ title, description }: { title: string; description?: ReactNode }) => (
  <div className="flex flex-col gap-1.5">
    <h1 id={AUTH_TITLE_ID} className="text-title-1">
      {title}
    </h1>
    {description != null && <p className="text-muted-foreground">{description}</p>}
  </div>
);
