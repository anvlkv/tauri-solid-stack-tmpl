/**
 * Translation catalogues, one namespace per **surface** (not per component).
 * A parity test walks every namespace so a key added to one locale but not the
 * other fails a test instead of rendering a raw key.
 */
import type { AppLocale } from "../lib/locales";
import errorsEn from "./locales/en/errors.json";
import shellEn from "./locales/en/shell.json";
import errorsZh from "./locales/zh-CN/errors.json";
import shellZh from "./locales/zh-CN/shell.json";

export const namespaces = ["shell", "errors"] as const;

export type Namespace = (typeof namespaces)[number];

/** One locale's catalogues, keyed by namespace. A catalogue nests plain strings. */
export type Catalogue = { readonly [key: string]: string | Catalogue };

export const catalogues: Record<AppLocale, Record<Namespace, Catalogue>> = {
  en: { shell: shellEn, errors: errorsEn },
  "zh-CN": { shell: shellZh, errors: errorsZh },
};
