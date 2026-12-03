import { For } from "solid-js";
import { useNsT } from "../lib/i18nT";
import { APP_NAME } from "../lib/identity";
import { invoke } from "../lib/ipc";
import { setAboutOpen } from "../state/menu";
import { toggleSidebar } from "../state/settings";
import { setThemeMode, THEME_MODES, themePreference, type ThemeMode } from "../state/themes";
import Button from "./Button";
import Icon from "./Icon";
import Popover from "./Popover";
import Tooltip from "./Tooltip";

const THEME_KEY: Record<ThemeMode, string> = {
  auto: "theme.auto",
  dark: "theme.dark",
  light: "theme.light",
};

export default function Toolbar() {
  const t = useNsT("shell");

  return (
    <header class="toolbar" data-testid="region.toolbar">
      <Tooltip label={t("toolbar.toggleSidebar")}>
        <Button
          class="toolbar-btn"
          aria-label={t("toolbar.toggleSidebar")}
          data-testid="toolbar.sidebar"
          onClick={toggleSidebar}
        >
          <Icon name="menu" />
        </Button>
      </Tooltip>

      <span class="toolbar-name">{APP_NAME}</span>
      <span class="toolbar-spacer" />

      <Tooltip label={t("toolbar.newWindow")}>
        <Button
          class="toolbar-btn"
          aria-label={t("toolbar.newWindow")}
          data-testid="toolbar.newWindow"
          onClick={() => void invoke("open_project_window")}
        >
          <Icon name="plus" />
        </Button>
      </Tooltip>

      <Popover
        label={t("toolbar.theme")}
        title={t("toolbar.theme")}
        testid="toolbar.theme"
        triggerClass="toolbar-btn"
      >
        <div class="theme-menu" role="group" aria-label={t("toolbar.theme")}>
          <For each={THEME_MODES}>
            {(mode) => (
              <Button
                class="theme-option"
                data-testid={`theme.${mode}`}
                aria-pressed={themePreference().mode === mode}
                onClick={() => setThemeMode(mode)}
              >
                {t(THEME_KEY[mode])}
              </Button>
            )}
          </For>
        </div>
      </Popover>

      <Tooltip label={t("toolbar.about")}>
        <Button
          class="toolbar-btn"
          aria-label={t("toolbar.about")}
          data-testid="toolbar.about"
          onClick={() => setAboutOpen(true)}
        >
          <Icon name="info" />
        </Button>
      </Tooltip>
    </header>
  );
}
