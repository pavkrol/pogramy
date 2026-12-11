import { t } from "@lingui/core/macro";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

import { Button } from "@/shared/ui/button";

import { TextField, type TextFieldProps } from "./text-field";

export const PasswordField = (props: Omit<TextFieldProps, "type" | "endAdornment">) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <TextField
      type={isVisible ? "text" : "password"}
      endAdornment={
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={isVisible ? t`Ukryj hasło` : t`Pokaż hasło`}
          aria-pressed={isVisible}
          onClick={() => setIsVisible((value) => !value)}
          className="text-muted-foreground"
        >
          {isVisible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </Button>
      }
      {...props}
    />
  );
};
