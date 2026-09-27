import { Moon, Sun } from "lucide-react";
import { useState } from "react";

import { applyTheme, currentTheme } from "@/shared/lib/theme";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

export const ThemeToggle = ({ className }: { className?: string }) => {
  const [theme, setTheme] = useState(currentTheme);
  const next = theme === "dark" ? "light" : "dark";

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={next === "dark" ? "Włącz ciemny motyw" : "Włącz jasny motyw"}
      className={cn("text-muted-foreground", className)}
      onClick={() => {
        applyTheme(next);
        setTheme(next);
      }}
    >
      {theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </Button>
  );
};
