/**
 * Locale detection and change wiring. The saved preference and OS locale are
 * resolved by the Rust core (it builds the native menu before any webview
 * exists); this module supplies the webview candidates and listens for changes.
 */
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { invoke } from "./ipc";
import { defaultLocale, normaliseLocale, type AppLocale } from "./locales";

function candidates(): string[] {
  const languages = navigator.languages ?? [];
  const all = [...languages, navigator.language].filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
  return [...new Set(all)];
}

export function getWebviewLocale(): AppLocale {
  return normaliseLocale(candidates()[0]);
}

export async function getInitialLocale(): Promise<AppLocale> {
  try {
    return normaliseLocale(await invoke<string>("initial_locale", { candidates: candidates() }));
  } catch {
    return getWebviewLocale() || defaultLocale;
  }
}

/** Subscribe to `app:locale` (the native View → Language switch). */
export function watchLocale(handler: (locale: AppLocale) => void): Promise<UnlistenFn> {
  return listen<string>("app:locale", (event) => handler(normaliseLocale(event.payload)));
}
