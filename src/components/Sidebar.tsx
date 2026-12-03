import { For } from "solid-js";
import { useNsT } from "../lib/i18nT";
import { openView, openViews } from "../state/workbench";
import { VIEWS, viewTitle } from "../state/views";
import Button from "./Button";

export default function Sidebar() {
  const t = useNsT("shell");

  return (
    <aside class="sidebar" data-testid="region.sidebar">
      <div class="sidebar-section-title">{t("sidebar.title")}</div>
      <For each={VIEWS}>
        {(view) => (
          <Button
            class="sidebar-view"
            classList={{ "is-open": openViews().includes(view.id) }}
            data-testid={`sidebar.view.${view.id}`}
            onClick={() => void openView(view.id)}
          >
            <span class="sidebar-view-icon" aria-hidden="true">
              {view.icon}
            </span>
            <span>{viewTitle(view.id)}</span>
          </Button>
        )}
      </For>
    </aside>
  );
}
