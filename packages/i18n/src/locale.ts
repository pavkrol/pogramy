export const LOCALES = ["pl", "en"] as const;

export type Locale = (typeof LOCALES)[number];

export const isLocale = (value: unknown): value is Locale =>
  LOCALES.some((locale) => locale === value);

// Dates and numbers: Polish formats, and day-first English with a 24-hour clock.
export const INTL_LOCALES: Record<Locale, string> = { pl: "pl-PL", en: "en-GB" };

// D-104: a saved choice first, then Polish for a Polish browser and English for any other.
export const detectLocale = (saved: unknown, languages: readonly string[]): Locale => {
  if (isLocale(saved)) {
    return saved;
  }
  return languages[0]?.toLowerCase().startsWith("pl") ? "pl" : "en";
};
