import { createSignal } from "solid-js";
import type { DockviewApi } from "dockview";
import { invoke } from "../lib/ipc";
import { dockApi } from "./dockApi";
import { isViewId, viewTitle, type ViewId } from "./views";

/**
 * Workbench tab registry. Tabs are opened from the Sidebar (a sibling region)
 * through the shared dockview API. Invariants: one tab per view, and a
 * popped-out view raises its window instead of duplicating the tab.
 */

/** The open view ids, in dockview order. */
export const [openViews, setOpenViews] = createSignal<ViewId[]>([]);

export function syncOpenViews(api: DockviewApi): void {
  setOpenViews(api.panels.map((panel) => panel.id).filter((id): id is ViewId => isViewId(id)));
}

/** Open a view's tab, or focus it if it is already open. */
export async function openView(id: ViewId): Promise<void> {
  const api = dockApi();
  if (!api) return;
  const existing = api.getPanel(id);
  if (existing) {
    existing.api.setActive();
    return;
  }
  // A popped-out view lives in its own window: raise it, don't duplicate the tab.
  const raised = await invoke<boolean>("focus_popout", { view: id }).catch(() => false);
  if (raised) return;
  const reference = api.groups[0] ?? api.addGroup();
  api.addPanel({
    id,
    component: id,
    title: viewTitle(id),
    position: { referenceGroup: reference, direction: "within" },
  });
}
