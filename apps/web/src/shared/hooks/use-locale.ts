import { useLingui } from "@lingui/react";
import type { Locale } from "@pogramy/i18n";
import { useEffect } from "react";

import { useSetLocale } from "@/api/me/mutations";
import { fromApiLocale, switchLocale, toApiLocale } from "@/shared/lib/locale";

export const useLocale = (): Locale => (useLingui().i18n.locale === "en" ? "en" : "pl");

// A language change remounts the screens, so what was handled outlives the component.
let handledLocale: string | undefined;

// D-104: the account keeps the language for emails; a choice made before signing in is saved once.
export const useAccountLocaleSync = (
  playerId: string | undefined,
  saved: "PL" | "EN" | null | undefined,
) => {
  const locale = useLocale();
  const setLocale = useSetLocale();

  useEffect(() => {
    const key = `${playerId}:${String(saved)}`;
    if (playerId === undefined || saved === undefined || handledLocale === key) {
      return;
    }
    handledLocale = key;
    if (saved === null) {
      setLocale.mutate(toApiLocale(locale));
    } else if (fromApiLocale(saved) !== locale) {
      void switchLocale(fromApiLocale(saved));
    }
  }, [playerId, saved, locale, setLocale]);
};

export const useChangeAccountLocale = () => {
  const setLocale = useSetLocale();
  return (next: Locale) => {
    void switchLocale(next);
    setLocale.mutate(toApiLocale(next));
  };
};
