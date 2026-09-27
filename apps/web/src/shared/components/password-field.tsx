import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

import { Button } from "@/shared/ui/button";

import { TextField, type TextFieldProps } from "./text-field";

export const PasswordField = (props: Omit<TextFieldProps, "type" | "endAdornment">) => {
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      type={visible ? "text" : "password"}
      endAdornment={
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={visible ? "Ukryj hasło" : "Pokaż hasło"}
          aria-pressed={visible}
          onClick={() => setVisible((value) => !value)}
          className="text-muted-foreground"
        >
          {visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </Button>
      }
      {...props}
    />
  );
};
