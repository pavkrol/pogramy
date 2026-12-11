import { useLingui } from "@lingui/react";
import type { Locale } from "@pogramy/i18n";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { useSetLocale } from "@/api/me/mutations";
import { fromApiLocale, switchLocale, toApiLocale } from "@/shared/lib/locale";

export const useLocale = (): Locale => (useLingui().i18n.locale === "en" ? "en" : "pl");

// D-104: the account keeps the language for emails; a choice made before signing in is saved once.
export const useAccountLocaleSync = (saved: "PL" | "EN" | null | undefined) => {
  const locale = useLocale();
  const setLocale = useSetLocale();
  const handledRef = useRef<string>(undefined);

  useEffect(() => {
    if (saved === undefined || handledRef.current === String(saved)) {
      return;
    }
    handledRef.current = String(saved);
    if (saved === null) {
      setLocale.mutate(toApiLocale(locale));
    } else if (fromApiLocale(saved) !== locale) {
      void switchLocale(fromApiLocale(saved));
    }
  }, [saved, locale, setLocale]);
};

export const useChangeAccountLocale = () => {
  const setLocale = useSetLocale();
  const queryClient = useQueryClient();
  return (next: Locale) => {
    void switchLocale(next);
    setLocale.mutate(toApiLocale(next), {
      onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["me"] }),
    });
  };
};
