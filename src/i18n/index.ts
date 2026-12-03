/**
 * The frontend i18n instance. English is the source language and the fallback: a
 * missing key renders the English string, never a raw key.
 */
import i18next from "i18next";
import { defaultLocale, isRtl, normaliseLocale, type AppLocale } from "../lib/locales";
import { catalogues, namespaces } from "./catalogues";

const resources = {
  en: catalogues.en,
  "zh-CN": catalogues["zh-CN"],
} as const;

/** Initialise i18next once, before the first render. Safe to call repeatedly. */
export function initI18n(initialLocale?: string | null): Promise<unknown> {
  if (i18next.isInitialized) return Promise.resolve(i18next);
  return i18next.init({
    resources,
    lng: normaliseLocale(initialLocale),
    fallbackLng: defaultLocale,
    defaultNS: "shell",
    ns: [...namespaces],
    interpolation: { escapeValue: false },
    returnEmptyString: false,
  });
}

/** Change the language and apply it to the document. */
export async function changeLocale(locale: AppLocale): Promise<void> {
  await i18next.changeLanguage(locale);
  applyDocumentLocale(locale);
}

/** Write `html[lang]` and `html[dir]` from the active locale. */
export function applyDocumentLocale(locale: string): void {
  const normalised = normaliseLocale(locale);
  document.documentElement.lang = normalised;
  document.documentElement.dir = isRtl(normalised) ? "rtl" : "ltr";
}
