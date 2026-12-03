/**
 * The one list of supported locales. Every consumer — i18next, the language
 * switcher, the Rust catalogue (which asserts the match from a unit test) and the
 * landing — derives from here.
 */

export const locales = ["en", "zh-CN"] as const;

export type AppLocale = (typeof locales)[number];

export const defaultLocale: AppLocale = "en";

/** Map a system tag (`en-GB`, `zh-Hans-CN`, `zh-TW`) onto a supported locale. */
export function normaliseLocale(value: string | null | undefined): AppLocale {
  if (!value) return defaultLocale;
  const normalised = value.trim().toLowerCase();
  if (!normalised) return defaultLocale;
  if (normalised === "zh-hans") return "zh-CN";
  const base = normalised.split(/[-_]/)[0];
  if (base === "zh") return "zh-CN";
  if (base === "en") return "en";
  return defaultLocale;
}

/** Every current locale is LTR; the set makes RTL a data change, not a redesign. */
const RTL_LOCALES: ReadonlySet<string> = new Set();

export function isRtl(locale: AppLocale): boolean {
  return RTL_LOCALES.has(locale);
}
