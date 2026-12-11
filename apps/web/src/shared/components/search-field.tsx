import { t } from "@lingui/core/macro";
import { Search, X } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

const DEBOUNCE_MS = 300;

interface SearchFieldProps {
  label: string;
  value: string;
  onSearch: (value: string) => void;
  className?: string;
}

// Design system Input with a search icon (D-087); typing searches after a short pause.
export const SearchField = ({ label, value, onSearch, className }: SearchFieldProps) => {
  const [text, setText] = useState(value);

  useEffect(() => {
    if (text.trim() === value) {
      return;
    }
    const timer = setTimeout(() => onSearch(text.trim()), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, value, onSearch]);

  return (
    <div className={cn("relative w-85", className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        type="search"
        aria-label={label}
        placeholder={label}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className="h-12 pr-11 pl-10 [&::-webkit-search-cancel-button]:hidden"
      />
      {text && (
        <Button
          variant="ghost"
          size="icon"
          aria-label={t`Wyczyść`}
          className="absolute top-1/2 right-1 size-10 -translate-y-1/2"
          onClick={() => setText("")}
        >
          <X aria-hidden />
        </Button>
      )}
    </div>
  );
};
