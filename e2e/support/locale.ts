import { defaultLocale, type AppLocale } from "../../src/lib/locales.ts";
import { waitFor } from "./dom.ts";
import { invokeCore } from "./ipc.ts";

/** The locale the document reports (`html[lang]`). */
export async function documentLocale(): Promise<string | null> {
  return (await browser.execute(() => document.documentElement.lang || null)) as string | null;
}

/**
 * Switch the app's language through the core's own command — the handler
 * **View → Language** runs. A native menu item cannot be clicked from WebDriver,
 * so this is the faithful seam.
 */
export async function setAppLocale(locale: string): Promise<AppLocale> {
  const chosen = await invokeCore<AppLocale>("set_app_locale", { locale });
  await waitFor(
    async () => (await documentLocale().catch(() => null)) === chosen,
    `the window did not switch to "${chosen}"`,
  );
  return chosen;
}

/** Put the suite back in English, whatever the previous file or the machine left. */
export async function ensureDefaultLocale(): Promise<void> {
  await browser.tauri.switchWindow("main").catch(() => {});
  let current: string | null = null;
  await browser
    .waitUntil(
      async () => {
        current = await documentLocale().catch(() => null);
        return current != null;
      },
      { timeout: 45_000, timeoutMsg: "no window reported a document language" },
    )
    .catch(() => undefined);
  if (current == null || current === defaultLocale) return;
  await setAppLocale(defaultLocale);
}
