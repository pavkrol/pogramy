import { useLocale } from "@/shared/hooks/use-locale";
import { switchLocale } from "@/shared/lib/locale";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

// D-104: before signing in, next to the theme toggle; it shows the language it switches to.
export const LanguageToggle = ({ className }: { className?: string }) => {
  const locale = useLocale();
  const next = locale === "pl" ? "en" : "pl";

  return (
    <Button
      variant="ghost"
      size="icon"
      lang={next}
      aria-label={next === "en" ? "Switch to English" : "Zmień na polski"}
      className={cn("text-button font-bold text-muted-foreground", className)}
      onClick={() => void switchLocale(next)}
    >
      {next.toUpperCase()}
    </Button>
  );
};
