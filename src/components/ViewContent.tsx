import { createResource, For, Match, Switch } from "solid-js";
import { appInfo } from "../lib/appInfo";
import { useNsT } from "../lib/i18nT";
import { APP_NAME } from "../lib/identity";
import { windowLabel } from "../lib/windowRole";
import { fontScale, nudgeFontScale, resetFontScale } from "../state/settings";
import {
  resolvedTheme,
  setThemeMode,
  THEME_MODES,
  themePreference,
  type ThemeMode,
} from "../state/themes";
import { isViewId } from "../state/views";
import Button from "./Button";

const THEME_KEY: Record<ThemeMode, string> = {
  auto: "theme.auto",
  dark: "theme.dark",
  light: "theme.light",
};

/** Render one Workbench view by id. Unknown ids stay visible rather than blank. */
export default function ViewContent(props: { id: string }) {
  return (
    <Switch fallback={<div class="view-unknown">{props.id}</div>}>
      <Match when={isViewId(props.id) && props.id === "overview"}>
        <Overview />
      </Match>
      <Match when={isViewId(props.id) && props.id === "settings"}>
        <Settings />
      </Match>
    </Switch>
  );
}

function Overview() {
  const t = useNsT("shell");
  const [info] = createResource(appInfo);

  return (
    <section class="view">
      <h1 class="view-title">{t("overview.title")}</h1>
      <p class="view-body">{t("overview.body")}</p>
      <p class="view-meta">
        {APP_NAME}
        {info() ? ` · v${info()?.version}` : ""}
      </p>
    </section>
  );
}

function Settings() {
  const t = useNsT("shell");

  return (
    <section class="view">
      <h1 class="view-title">{t("settings.title")}</h1>

      <div class="setting-row">
        <span class="setting-label">{t("settings.scale")}</span>
        <div class="setting-controls">
          <Button
            class="control-btn"
            data-testid="settings.scale.decrease"
            onClick={() => nudgeFontScale(-1)}
          >
            −
          </Button>
          <span class="setting-value" data-testid="settings.scale.value">
            {Math.round(fontScale() * 100)}%
          </span>
          <Button
            class="control-btn"
            data-testid="settings.scale.increase"
            onClick={() => nudgeFontScale(1)}
          >
            +
          </Button>
          <Button class="control-btn" data-testid="settings.scale.reset" onClick={resetFontScale}>
            {t("settings.reset")}
          </Button>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label">{t("settings.theme")}</span>
        <div class="setting-controls">
          <For each={THEME_MODES}>
            {(mode) => (
              <Button
                class="control-btn"
                data-testid={`settings.theme.${mode}`}
                aria-pressed={themePreference().mode === mode}
                onClick={() => setThemeMode(mode)}
              >
                {t(THEME_KEY[mode])}
              </Button>
            )}
          </For>
          <span class="setting-value" data-testid="settings.theme.resolved">
            {resolvedTheme()}
          </span>
        </div>
      </div>

      <div class="setting-row">
        <span class="setting-label">{t("settings.window")}</span>
        <span class="setting-value" data-testid="settings.window.label">
          {windowLabel}
        </span>
      </div>
    </section>
  );
}
