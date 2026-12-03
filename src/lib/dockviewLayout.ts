import type { SerializedDockview } from "dockview";

/**
 * Strip panels the caller does not want persisted and prune what their leaves
 * leave empty. Returns `null` when nothing is left.
 */
export function sanitizeLayout(
  layout: SerializedDockview | null,
  drop: (panelId: string) => boolean,
): SerializedDockview | null {
  if (!layout) return null;
  const panels: Record<string, { id: string; [key: string]: unknown }> = {};
  for (const [id, state] of Object.entries(layout.panels ?? {})) {
    if (!drop(id)) panels[id] = state as { id: string };
  }
  if (Object.keys(panels).length === 0) return null;

  const root = pruneNode(layout.grid?.root as SerializedNode | undefined, drop, true);
  if (!root) return null;
  const next: SerializedDockview = {
    ...layout,
    grid: { ...layout.grid, root } as SerializedDockview["grid"],
    panels,
  };
  if (next.activeGroup && !hasGroup(root, next.activeGroup)) delete next.activeGroup;
  next.floatingGroups = pruneGroups(
    layout.floatingGroups as SerializedGroup[] | undefined,
    drop,
  ) as SerializedDockview["floatingGroups"];
  next.popoutGroups = pruneGroups(
    layout.popoutGroups as SerializedGroup[] | undefined,
    drop,
  ) as SerializedDockview["popoutGroups"];
  return next;
}

interface SerializedNode {
  type: "leaf" | "branch";
  data: unknown;
  size?: number;
  visible?: boolean;
}

interface GroupView {
  id: string;
  views: string[];
  activeView?: string;
  [key: string]: unknown;
}

interface SerializedGroup {
  data?: GroupView;
  grid?: { root: SerializedNode; [key: string]: unknown };
  [key: string]: unknown;
}

function pruneNode(
  node: SerializedNode | undefined,
  drop: (id: string) => boolean,
  isRoot = false,
): SerializedNode | null {
  if (!node) return null;
  if (node.type === "leaf") {
    const leaf = pruneGroup(node.data as GroupView, drop);
    return leaf ? { ...node, data: leaf } : null;
  }
  const children = (node.data as SerializedNode[])
    .map((child) => pruneNode(child, drop))
    .filter((child): child is SerializedNode => child != null);
  if (children.length === 0) return null;
  if (children.length === 1 && !isRoot) return children[0];
  return { ...node, data: children };
}

function pruneGroup(group: GroupView, drop: (id: string) => boolean): GroupView | null {
  const views = group.views.filter((view) => !drop(view));
  if (views.length === 0) return null;
  const activeView =
    group.activeView && views.includes(group.activeView) ? group.activeView : undefined;
  return { ...group, views, activeView };
}

function pruneGroups(
  groups: SerializedGroup[] | undefined,
  drop: (id: string) => boolean,
): SerializedGroup[] | undefined {
  if (!groups) return groups;
  const kept: SerializedGroup[] = [];
  for (const group of groups) {
    if (group.data) {
      const data = pruneGroup(group.data, drop);
      if (data) kept.push({ ...group, data });
    } else if (group.grid) {
      const root = pruneNode(group.grid.root, drop);
      if (root) kept.push({ ...group, grid: { ...group.grid, root } });
    } else {
      kept.push(group);
    }
  }
  return kept;
}

function hasGroup(node: SerializedNode, groupId: string): boolean {
  if (node.type === "leaf") return (node.data as GroupView).id === groupId;
  return (node.data as SerializedNode[]).some((child) => hasGroup(child, groupId));
}
