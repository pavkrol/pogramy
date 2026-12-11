import { i18n, type Messages } from "@lingui/core";
import { detectLocale, INTL_LOCALES, type Locale } from "@pogramy/i18n";

import { readStored, writeStored } from "@/shared/lib/browser-storage";

const KEY = "locale";

const CATALOGS: Record<Locale, () => Promise<{ messages: Messages }>> = {
  pl: () => import("@pogramy/i18n/locales/pl.po"),
  en: () => import("@pogramy/i18n/locales/en.po"),
};

export const currentLocale = (): Locale => (i18n.locale === "en" ? "en" : "pl");

// Dates, weekdays and numbers in the active language.
export const intlLocale = () => INTL_LOCALES[currentLocale()];

const activate = async (locale: Locale) => {
  const { messages } = await CATALOGS[locale]();
  i18n.loadAndActivate({ locale, messages });
  document.documentElement.lang = locale;
};

// D-104: before the first render, so no screen shows in the wrong language first.
export const startLocale = () =>
  activate(detectLocale(readStored("local", KEY), navigator.languages));

// The API names languages in capitals (schema.graphql, Locale).
export const toApiLocale = (locale: Locale) => (locale === "en" ? "EN" : "PL");

export const fromApiLocale = (locale: "PL" | "EN"): Locale => (locale === "EN" ? "en" : "pl");

export const switchLocale = async (locale: Locale) => {
  writeStored("local", KEY, locale);
  await activate(locale);
};
