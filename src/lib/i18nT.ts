/**
 * Namespace-bound translators. `useNsT` stays reactive; `translate` is the
 * lookup for module-level helpers, reading a revision signal so a memo or JSX
 * expression re-runs after a language switch.
 */
import i18next, { type TFunction } from "i18next";
import { createSignal } from "solid-js";
import { useTranslation } from "solid-i18next";
import type { Namespace } from "../i18n/catalogues";

export type Translate = (key: string, options?: Record<string, unknown>) => string;

const [languageRevision, setLanguageRevision] = createSignal(0);
export { languageRevision };
i18next.on("languageChanged", () => setLanguageRevision((revision) => revision + 1));

export function useNsT(namespace: Namespace): Translate {
  const [t] = useTranslation(namespace);
  const bound = t as TFunction;
  return (key, options) => bound(key, { ns: namespace, ...(options ?? {}) });
}

export function translate(
  namespace: Namespace,
  key: string,
  options?: Record<string, unknown>,
): string {
  languageRevision();
  return i18next.t(key, { ns: namespace, ...(options ?? {}) });
}
