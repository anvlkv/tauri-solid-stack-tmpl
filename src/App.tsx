import { createSignal, onCleanup, onMount, Show } from "solid-js";
import AboutDialog from "./components/AboutDialog";
import Sidebar from "./components/Sidebar";
import Splitter from "./components/Splitter";
import Toolbar from "./components/Toolbar";
import Workbench from "./components/Workbench";
import { useNsT } from "./lib/i18nT";
import { APP_SLUG } from "./lib/identity";
import { createSplitter } from "./lib/splitter";
import { windowLabel } from "./lib/windowRole";
import { aboutOpen, initMenuEvents, setAboutOpen } from "./state/menu";
import { setSidebarOpen, sidebarOpen } from "./state/settings";

/**
 * The shell. Timeline-style regions (Toolbar, Sidebar, Workbench, Status) are
 * fixed; the Workbench is the only tabbed area. The exact regions are a starting
 * point — keep the rule (one tabbed region) and rearrange the rest freely.
 */
export default function App() {
  const t = useNsT("shell");
  const [sidebarWidth, setSidebarWidth] = createSignal(240);
  let disposeMenu: (() => void) | undefined;

  const clampSidebar = (width: number) => Math.round(Math.min(520, Math.max(160, width)));
  const sidebarSplitter = createSplitter({
    axis: "x",
    read: sidebarWidth,
    write: setSidebarWidth,
    clamp: clampSidebar,
  });

  onMount(() => {
    void initMenuEvents()
      .then((unlisten) => {
        disposeMenu = unlisten;
      })
      .catch((err) => console.error("could not listen for menu events", err));
  });
  onCleanup(() => disposeMenu?.());

  return (
    <div class="app-shell" data-testid="app" data-app={APP_SLUG}>
      <Toolbar />
      <main class="app-main">
        <div class="app-top">
          <Show when={sidebarOpen()}>
            <div class="sidebar-host" style={{ width: `${sidebarWidth()}px` }}>
              <Sidebar />
            </div>
            <Splitter
              orientation="vertical"
              testId="splitter.sidebar"
              label={t("toolbar.toggleSidebar")}
              ariaLabel={t("toolbar.toggleSidebar")}
              handlers={sidebarSplitter}
            />
          </Show>
          <Workbench />
        </div>
      </main>

      <footer class="status-bar" data-testid="region.status">
        <span>{t("status.ready")}</span>
        <span class="status-window">
          {t("status.window")}: {windowLabel}
        </span>
        <button
          class="status-link"
          data-testid="status.sidebar"
          onClick={() => setSidebarOpen(!sidebarOpen())}
        >
          {t("toolbar.toggleSidebar")}
        </button>
      </footer>

      <AboutDialog open={aboutOpen()} onOpenChange={setAboutOpen} />
    </div>
  );
}
