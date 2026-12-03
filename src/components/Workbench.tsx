import { DockviewComponent, themeDark, themeLight, type ContextMenuItem } from "dockview";
import "dockview/dist/styles/dockview.css";
import { createEffect, onCleanup, onMount } from "solid-js";
import { render } from "solid-js/web";
import { languageRevision, useNsT } from "../lib/i18nT";
import { setDockApi } from "../state/dockApi";
import { popoutView } from "../state/popout";
import { resolvedTheme } from "../state/themes";
import { syncOpenViews } from "../state/workbench";
import { viewTitle } from "../state/views";
import EmptyState from "./EmptyState";
import ViewContent from "./ViewContent";

/**
 * The Workbench is the **only** tabbed area, so dockview is mounted here and
 * nowhere else. Tabs are pointer-dragged (HTML5 DnD is unreliable in the system
 * WebView) and can be popped out into native windows from the tab menu.
 */
export default function Workbench() {
  const t = useNsT("shell");
  let host!: HTMLElement;
  let dockview: DockviewComponent | undefined;

  const dockTheme = () => (resolvedTheme() === "light" ? themeLight : themeDark);

  onMount(() => {
    dockview = new DockviewComponent(host, {
      theme: dockTheme(),
      dndStrategy: "pointer",
      getTabContextMenuItems: ({ panel }): ContextMenuItem[] => [
        { label: t("workbench.menu.popOut"), action: () => void popoutView(panel.id) },
        "separator",
        { label: t("workbench.menu.closeTab"), action: () => panel.api.close() },
      ],
      createComponent: (options) => {
        const element = document.createElement("div");
        element.className = "workbench-panel";
        let dispose: (() => void) | undefined;
        return {
          element,
          init: () => {
            dispose = render(() => <ViewContent id={options.name} />, element);
          },
          dispose: () => dispose?.(),
        };
      },
      createWatermarkComponent: () => {
        const element = document.createElement("div");
        element.className = "workbench-watermark";
        element.dataset.testid = "workbench.watermark";
        let dispose: (() => void) | undefined;
        return {
          element,
          init: () => {
            dispose = render(() => <Watermark />, element);
          },
          dispose: () => dispose?.(),
        };
      },
    });

    const api = dockview.api;
    setDockApi(api);

    const sync = () => syncOpenViews(api);
    api.onDidAddPanel(sync);
    api.onDidRemovePanel(sync);
    sync();

    // A language switch and a theme switch re-apply imperatively.
    createEffect(() => {
      languageRevision();
      for (const panel of api.panels) panel.api.setTitle(viewTitle(panel.id));
      api.updateOptions({ theme: dockTheme() });
    });
  });

  onCleanup(() => {
    setDockApi(null);
    dockview?.dispose();
  });

  return (
    <section class="app-workbench" data-testid="region.workbench" ref={(node) => (host = node)} />
  );
}

function Watermark() {
  const t = useNsT("shell");
  return (
    <EmptyState
      icon="◫"
      title={t("workbench.watermarkTitle")}
      hint={t("workbench.watermarkHint")}
    />
  );
}
