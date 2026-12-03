import { For } from "solid-js";
import { useNsT } from "./lib/i18nT";

/** The app-wide Keyboard Shortcuts window. Static copy; wire it to your registry. */
const ROWS = [
  ["shortcuts.newWindow", "Ctrl/Cmd + N"],
  ["shortcuts.closeWindow", "Ctrl/Cmd + W"],
  ["shortcuts.toggleSidebar", "Ctrl/Cmd + B"],
  ["shortcuts.openOverview", "Ctrl/Cmd + 1"],
  ["shortcuts.openSettings", "Ctrl/Cmd + ,"],
  ["shortcuts.popOut", "Ctrl/Cmd + Shift + O"],
] as const;

export default function ShortcutsApp() {
  const t = useNsT("shell");

  return (
    <div class="shortcuts-shell" data-testid="region.shortcuts">
      <h1 class="view-title">{t("shortcuts.title")}</h1>
      <dl class="shortcuts-list">
        <For each={ROWS}>
          {([key, chord]) => (
            <>
              <dt>{t(key)}</dt>
              <dd>
                <kbd>{chord}</kbd>
              </dd>
            </>
          )}
        </For>
      </dl>
    </div>
  );
}
