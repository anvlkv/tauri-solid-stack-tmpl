/* @refresh reload */
import { reportStartupFailure } from "./boot";
import { render } from "solid-js/web";
import App from "./App";
import PopoutApp from "./PopoutApp";
import ShortcutsApp from "./ShortcutsApp";
import { invoke } from "./lib/ipc";
import { applyDocumentLocale, changeLocale, initI18n } from "./i18n";
import { getInitialLocale, watchLocale } from "./lib/locale";
import { isProjectWindow, isShortcutsWindow } from "./lib/windowRole";
import "./styles/base.css";
import "./styles/app.css";
import "./styles/controls.css";
import "./styles/popover.css";

void start();

async function start(): Promise<void> {
  const root = document.getElementById("root");
  if (!root) {
    reportStartupFailure("the #root element is missing from index.html");
    return;
  }

  try {
    // E2E scaffolding is loaded only when the WebDriver service launched the app.
    const e2e = await invoke<boolean>("e2e_enabled").catch(() => false);
    if (e2e) {
      try {
        await import("@wdio/tauri-plugin");
      } catch (err) {
        reportStartupFailure("the E2E plugin failed to load", err);
      }
    }

    const locale = await getInitialLocale();
    await initI18n(locale);
    applyDocumentLocale(locale);
    void watchLocale((next) => void changeLocale(next)).catch((err) =>
      console.error("could not watch the locale", err),
    );

    render(() => {
      if (isShortcutsWindow) return <ShortcutsApp />;
      if (!isProjectWindow) return <PopoutApp />;
      return <App />;
    }, root);
  } catch (err) {
    reportStartupFailure("the app failed to render", err);
  }
}
