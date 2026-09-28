import { Moon, Sun } from "lucide-react";

import { useTheme } from "@/shared/hooks/use-theme";
import type { Theme } from "@/shared/lib/theme";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

export const ThemeIcon = ({ theme, className }: { theme: Theme; className?: string }) =>
  theme === "dark" ? (
    <Sun className={className} aria-hidden />
  ) : (
    <Moon className={className} aria-hidden />
  );

interface ThemeToggleProps {
  labelled?: boolean;
  className?: string;
}

export const ThemeToggle = ({ labelled = false, className }: ThemeToggleProps) => {
  const { theme, label, toggle } = useTheme();

  return (
    <Button
      variant={labelled ? "nav" : "ghost"}
      size={labelled ? "md" : "icon"}
      aria-label={labelled ? undefined : label}
      className={cn(!labelled && "text-muted-foreground", className)}
      onClick={toggle}
    >
      <ThemeIcon theme={theme} className={labelled ? "size-4.5" : "size-5"} />
      {labelled && label}
    </Button>
  );
};
