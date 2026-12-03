---
name: dockview-vanilla
description: Reference for building applications with `dockview` (the framework-agnostic JavaScript/TypeScript package) — a zero-dependency layout manager supporting tabs, groups, grids, and split views. Covers installation and the CSS import, the DockviewComponent and createDockview entry points, component/tab/watermark renderers, the DockviewOptions, the DockviewApi / DockviewPanelApi / DockviewGroupPanelApi, adding panels and groups, serialization (toJSON/fromJSON), theming, floating groups, popout windows, edge groups, tab groups, and events. Use when writing, debugging, or explaining code that consumes `dockview`, or when adding docking, split, or grid layouts to a plain JS/TS app.
---

# dockview — Consumer Reference (vanilla JS/TS)

`dockview` is a zero-dependency docking layout manager: panels arranged in tabbed **groups**, which can be dragged, docked to edges, split, floated, popped out into native browser windows, and serialized. It is framework-agnostic — if you use React, Vue, or Angular, install the matching binding (`dockview-react`, `dockview-vue`, `dockview-angular`) instead; those wrap this package.

This skill is the *consumer* reference — how to install and drive the public API. It targets the published `dockview` package only.

## When to use

Use when the task involves constructing a `DockviewComponent` (or `createDockview`/`createGridview`/`createSplitview`/`createPaneview`), writing `createComponent`/`createTabComponent` renderers, adding/removing panels, serializing layout state, theming, or wiring the `DockviewApi` / `DockviewPanelApi` / `DockviewGroupPanelApi`.

## Installation

```bash
npm install dockview
```

Import the stylesheet (the package ships compiled CSS):

```css
@import 'dockview/dist/styles/dockview.css';
```

Import the API:

```ts
import { DockviewComponent, themeDark } from 'dockview';
```

## Mental model (60 seconds)

- The **component** (`DockviewComponent`) is the layout engine. It manages **groups** (tabbed containers), each holding one or more **panels** (individual content views). Only one panel per group is visible/active at a time; the rest are hidden behind their tabs.
- You supply **renderers** (via the `createComponent` option) that map a panel's `component` name to the DOM shown in its tab body. Dockview owns all layout DOM; you own panel content DOM.
- The public surface is the **API** objects: `component.api` (the `DockviewApi`), each panel's `panel.api` (`DockviewPanelApi`), and each group's `group.api` (`DockviewGroupPanelApi`). Prefer these over touching internals.
- **Layout is serializable**: `api.toJSON()` snapshots the whole layout, `api.fromJSON(data)` restores it.

## Minimal example

```ts
import { DockviewComponent, themeDark } from 'dockview';

const element = document.getElementById('app')!;

const dockview = new DockviewComponent(element, {
    theme: themeDark,
    createComponent: (options) => {
        switch (options.name) {
            case 'my-component':
                return {
                    init: (params) => {
                        params.containerElement.textContent = 'Hello World';
                    },
                };
        }
    },
});

dockview.addPanel({
    id: 'panel_1',
    component: 'my-component',
});
```

## Entry points

| Export | Purpose |
| --- | --- |
| `new DockviewComponent(element, options)` | Full dock layout (tabs + groups + docking). Returns the component; use `.api` or call methods on it directly. |
| `createDockview(element, options)` | Convenience wrapper returning just the `DockviewApi`. |
| `createSplitview(element, options)` | 1-D resizable panes in a column/row. |
| `createGridview(element, options)` | 2-D grid of resizable panes (no tabs). |
| `createPaneview(element, options)` | Horizontal pane bar (VS Code bottom-panel style). |

The rest of this skill focuses on the **dockview** layout (tabs + groups + docking).

## Component renderers

`DockviewComponentOptions` requires one option: `createComponent`, which maps a component name to the DOM for that panel's content. The other renderer factories are optional.

```ts
interface CreateComponentOptions { id: string; name: string; }

// Content — rendered in the panel body.
interface IContentRenderer {
    element: HTMLElement;
    init(params: GroupPanelPartInitParameters): void;
    onShow?(): void;   // called when the panel becomes visible/active
    onHide?(): void;   // called when it is hidden
    dispose?(): void;
    update?(event: PanelUpdateEvent): void;  // params changed
    layout?(width: number, height: number): void;
    focus?(): void;
    toJSON?(): object;
}
```

`init` receives `GroupPanelPartInitParameters`:

```ts
{
    params: Parameters;        // the panel's params object
    title: string;
    api: DockviewPanelApi;     // this panel
    containerApi: DockviewApi; // the whole dockview
}
```

Full option list (`DockviewComponentOptions`):

```ts
new DockviewComponent(element, {
    createComponent: (options) => IContentRenderer,          // REQUIRED
    defaultTabComponent?: string,                            // component id for the default tab renderer
    createTabComponent?: (options) => ITabRenderer | undefined,
    createWatermarkComponent?: () => IWatermarkRenderer,     // shown when no panels exist
    createRightHeaderActionComponent?: (group) => IHeaderActionsRenderer,
    createLeftHeaderActionComponent?: (group) => IHeaderActionsRenderer,
    createPrefixHeaderActionComponent?: (group) => IHeaderActionsRenderer,
    createContextMenuItemComponent?: (options) => IContextMenuItemRenderer | undefined,
    // ...plus DockviewOptions (see below)
});
```

`ITabRenderer` is identical to `IContentRenderer` except `init` also receives `tabLocation` (top/bottom/left/right). `IHeaderActionsRenderer` has `{ element, init(params) }` and can return an `element` (e.g. a button) that is appended to the group header. `IWatermarkRenderer` has `{ element, init(params) }` where params carry `containerApi` and the optional `group`.

## Options (`DockviewOptions`)

Notable options (all optional except `createComponent`):

| Option | Purpose |
| --- | --- |
| `theme` | A `DockviewTheme` (see [Theming](#theming)). |
| `defaultRenderer` | `'onlyWhenVisible'` (default) or `'always'` — controls whether hidden panel DOM is kept mounted. |
| `proportionalLayout` | `true` (default) redistributes space proportionally on resize; `false` gives VS Code behaviour (last group absorbs extra space). |
| `singleTabMode` | `'fullwidth'` renders a single tab as a full-width bar; `'default'` keeps a normal tab. |
| `hideBorders` | Hide group borders. |
| `disableFloatingGroups` | Disable floating groups. |
| `floatingGroupDragHandle` | `'titlebar'` (default, dedicated drag handle) or `'tabbar'`. |
| `floatingGroupBounds` | Constrain floating groups (`'boundedWithinViewport'` or an object). |
| `popoutUrl` | URL of the host page used for popout windows (required for popouts). |
| `defaultHeaderPosition` | `'top'` (default), `'bottom'`, `'left'`, `'right'` — tab header position for new groups. |
| `locked` | Lock the whole layout against drag interactions. |
| `className` | Extra class on the root element. |
| `noPanelsOverlay` | `'watermark'` (default) or `'emptyGroup'` — what shows when no panels exist. |
| `disableDnd` | Disable drag-and-drop entirely. |
| `dndEdges` | Shape the outer drop overlay (or `false` to disable edge drop). |
| `dndStrategy` | `'auto'` (default), `'pointer'`, or `'html5'` — which drag backend to use. |
| `dndCompass` | Enable an aim-at-a-cell DnD compass over groups. |
| `overflow` | `{ mode: 'dropdown' | 'wrap', search?, mru? }` — how overflowing tabs behave. |
| `getTabContextMenuItems` | Return items for the tab right-click context menu (built-in string shortcuts or config objects). |
| `keyboardNavigation` | `true` or an options object to operate the dock with the keyboard. |
| `layoutHistory` | `{ enabled: true }` enables undo/redo (`api.undo()` / `api.redo()`). |
| `autoHideEdgeGroups` / `dockToEdgeGroups` | Edge-group behaviour (see [Edge groups](#edge-groups)). |
| `pinnedTabs` | `{ enabled: true }` enables pinned tabs. |
| `tabGroupColors` / `tabGroupAccent` | Tab group color palette and accent mode. |
| `updateOptions(options)` | Mutate options at runtime (e.g. `proportionalLayout`, `locked`). |

Full option list and semantics live in `packages/dockview-core/src/dockview/options.ts` (`DockviewOptions`).

## Adding panels

`api.addPanel(options)` (and `component.addPanel(options)`). Core fields:

```ts
interface AddPanelOptions {
    id: string;               // unique panel id
    component: string;        // matches createComponent options.name
    tabComponent?: string;    // matches createTabComponent options.name
    title?: string;           // shown in the default tab
    params?: object;          // passed to the content renderer's init()
    renderer?: 'onlyWhenVisible' | 'always'; // overrides defaultRenderer
    inactive?: boolean;       // true: add without activating
    initialWidth?: number;    // when adding to a floating group
    initialHeight?: number;
    minimumWidth?/minimumHeight?/maximumWidth?/maximumHeight?: number;
}
```

Position — one of:

```ts
// Place relative to another panel, or a group.
dockview.addPanel({
    id: 'a', component: 'c',
    position: { referencePanel: 'otherPanelId', direction: 'right' },
});
// direction: 'left' | 'right' | 'above' | 'below' | 'within'
//   (or, with referenceGroup: a group id/object)

// Add as a floating group instead of docking into the grid:
dockview.addPanel({ id: 'a', component: 'c', floating: true });
```

With no position, the panel is added to the active group (creating a group if the grid is empty).

Related `DockviewApi` methods: `addGroup(options)`, `removeGroup(group)`, `getGroup(id)`, `removePanel(panel)`, `getPanel(id)`, `closeAllGroups()`, `clear()`, `focus()`, `layout(width, height)`.

## Panel API (`DockviewPanelApi`)

Access via `panel.api` (or the `api` passed to a content renderer's `init`). Key members:

- Properties: `id`, `component`, `tabComponent`, `group` (the `DockviewGroupPanel`), `title`, `params`, `renderer`, `isPinned`, `isGroupActive`, `location`, `isActive`, `isVisible`, `width`/`height`, `minimumWidth`/`minimumHeight`/`maximumWidth`/`maximumHeight`.
- Methods: `setTitle(title)`, `setPinned(pinned)`, `setRenderer(renderer)`, `moveTo(options)`, `maximize()`, `isMaximized()`, `exitMaximized()`, `close()`, `getWindow()`, `setActive()`, `setSize({ width, height })`.
- Events: `onDidTitleChange`, `onDidChangePinned`, `onDidRendererChange`, `onDidActiveGroupChange`, `onDidGroupChange`, `onDidLocationChange`, `onDidSizeChange`, `onDidDimensionChange`, `onDidActiveChange`, `onDidVisibilityChange`.

```ts
panel.api.setTitle('Renamed');
panel.api.close();
panel.api.moveTo({ group: otherGroup, position: 'center' });
```

## Group API (`DockviewGroupPanelApi`) and `DockviewGroupPanel`

A group is the tabbed container. Get it via `panel.api.group`, `api.getGroup(id)`, or `api.groups`.

`DockviewGroupPanel` (the object) exposes: `id`, `api`, `model`, `panels` (`IDockviewPanel[]`), `activePanel`, `size`, `locked`, `header`.

`DockviewGroupPanelApi` key members:

- Properties: `location` (`{ type: 'grid' | 'floating' | 'popout' | 'edge' }`), `locked`, `boundingBox`, `isActive`, `isVisible`, `width`/`height`.
- Methods: `moveTo(options)`, `setHeaderPosition(pos)`, `getHeaderPosition()`, `maximize()`, `isMaximized()`, `exitMaximized()`, `close()`, `setSize({ width, height })`, `collapse()`, `expand()`, `isCollapsed()`, `isPeeking()`, `setAutoHide(value)`, `isAutoHide()`, `getWindow()`.
- Events: `onDidLocationChange`, `onDidActivePanelChange`, `onDidCollapsedChange`, `onDidPeekChange`, `onDidHeaderDirectionChange`.

## Dockview API (`DockviewApi`)

`const api = dockview.api;` (or `createDockview(element, options)`). Key properties: `id`, `width`/`height`, `minimumWidth`/`minimumHeight`/`maximumWidth`/`maximumHeight`, `size`, `panels`, `groups`, `activePanel`, `activeGroup`, `totalPanels`, `canUndo`/`canRedo`, `smartGuidesEnabled`, `messages`.

Key methods:

| Method | Purpose |
| --- | --- |
| `addPanel(options)` | Add a panel (see [Adding panels](#adding-panels)). |
| `removePanel(panel)` / `getPanel(id)` | Remove / retrieve a panel. |
| `addGroup(options?)` / `removeGroup(group)` / `getGroup(id)` | Manage groups. |
| `closeAllGroups()` / `clear()` | Close everything / clear the grid. |
| `fromJSON(data, options?)` / `toJSON()` | Restore / snapshot the layout. |
| `updateOptions(options)` | Mutate options at runtime. |
| `focus()` / `layout(width, height)` | Focus / manually resize. |
| `activateNext()` / `activatePrevious()` | Cycle the active group. |
| `moveToNext()` / `moveToPrevious()` | Move the active panel between groups. |
| `maximizeGroup(group)` / `exitMaximizedGroup()` / `hasMaximizedGroup()` | Maximize a group. |
| `addFloatingGroup(item, options?)` | Float a panel/group into a floating window. |
| `addPopoutGroup(item, options?)` | Pop a panel/group into a new browser window. |
| `addEdgeGroup(position, options)` / `removeEdgeGroup(position)` | Add/remove an edge group. |
| `revealEdgeGroupWithData(position, { groupId, panelId })` | Reveal a collapsed edge group. |
| `pinEdgeGroup(position)` / `autoHideEdgeGroup(position)` / `peekEdgeGroup(position, peek)` | Edge-group behaviour. |
| `undo()` / `redo()` / `clearHistory()` | Layout history (requires `layoutHistory.enabled`). |
| `createTabGroup(options)` / `dissolveTabGroup(id)` / `addPanelToTabGroup(...)` / `removePanelFromTabGroup(...)` / `getTabGroups()` / `moveTabGroup(...)` | Tab groups. |

Events (each accepts a listener and returns a disposable): `onDidAddPanel`, `onDidRemovePanel`, `onDidActivePanelChange`, `onDidActiveGroupChange`, `onDidAddGroup`, `onDidRemoveGroup`, `onDidMovePanel`, `onDidDrop`, `onWillDrop`, `onDidLayoutChange`, `onDidLayoutFromJSON`, `onWillDragPanel`/`onWillDragGroup`, `onDidMaximizedGroupChange`, `onDidPanelPinnedChange`, popout events (`onDidAddPopoutGroup`, `onDidRemovePopoutGroup`, `onDidOpenPopoutWindowFail`, `onWillClosePopoutWindow`), and tab-group events (`onDidCreateTabGroup`, `onDidDestroyTabGroup`, etc.).

## Serialization

```ts
const layout = api.toJSON();        // SerializedDockview
localStorage.setItem('layout', JSON.stringify(layout));

api.fromJSON(JSON.parse(saved));    // restore
```

`fromJSON` accepts `{ reuseExistingPanels: boolean }` to re-home already-mounted panels instead of recreating them. `SerializedDockview` holds `grid` (root layout tree), `panels` (a flat `Record<id, GroupviewPanelState>` of panel metadata: `id`, `component`, `title`, `params`, `renderer`, `pinned`, constraints), `activeGroup`, plus optional `floatingGroups`, `popoutGroups`, and `edgeGroups`. The `api.onDidLayoutFromJSON` event fires after a restore.

## Theming

Built-in themes are exported from `dockview`:

```ts
import { themeDark, themeLight, themeAbyss, themeDracula, themeNord,
         themeVisualStudio, themeMonokai, themeSolarizedLight, themeCatppuccinMocha } from 'dockview';
```

Each has `light`/`dark` variants plus `*Spaced` variants (`themeAbyssSpaced`, `themeLightSpaced`, `themeNordSpaced`, …) which add inter-group gaps. Pass the theme to `new DockviewComponent(element, { theme })`.

Every visual is driven by `--dv-*` CSS custom properties, so you can override without rebuilding SCSS:

```css
:root {
    --dv-group-view-background-color: #1e1e1e;
    --dv-tabs-and-actions-container-background-color: #252526;
    --dv-activegroup-visiblepanel-tab-color: white;
    --dv-sash-color: transparent;
    --dv-active-sash-color: #007acc;
    --dv-tabs-and-actions-container-height: 35px;
}
```

Override on `:root`, a container, or the dockview root element. The full variable catalog is in `theme.scss` (the `dockview-theme-core-mixin` block).

## Edge groups

Edge groups pin a group to a layout edge (left/right/top/bottom) with collapse/expand behaviour, VS Code side-bar style.

```ts
const edge = api.addEdgeGroup('left', { panels: [{ id: 'side', component: 'side' }] });
// or drag a panel to the far edge when dockToEdgeGroups is enabled.
```

Enable drag-to-edge with `dockToEdgeGroups: { left: true, right: true }` and auto-hide/pinnable behaviour with `autoHideEdgeGroups: true`. Control at runtime via `api.getEdgeGroup(position)` → `collapse()` / `expand()` / `setAutoHide(value)`, and `api.pinEdgeGroup` / `api.autoHideEdgeGroup` / `api.peekEdgeGroup`.

## Floating groups & popout windows

- **Floating groups** — drag a tab/group away, or `api.addFloatingGroup(item)`. Positioned inside the same document.
- **Popout windows** — `api.addPopoutGroup(item)` moves a panel/group into a separate browser window. Requires the `popoutUrl` option pointing at a host page that loads your app. Popout content lives in a different `window`/`document`, so code bound to the main window must be re-mounted via `panel.api.getWindow()`.

## Tab groups

Colored chip-based visual grouping of tabs within a group. Manage programmatically with `api.createTabGroup({ label, color })`, `api.dissolveTabGroup(id)`, `api.addPanelToTabGroup(...)`, `api.removePanelFromTabGroup(...)`, `api.moveTabGroup(...)`. Theme with `tabGroupColors` / `tabGroupAccent` options.

## Other layout strategies

- **Splitview** (`createSplitview`) — a single row/column of resizable panes (`orientation: 'vertical' | 'horizontal'`).
- **Gridview** (`createGridview`) — a 2-D grid of resizable panes with no tabs.
- **Paneview** (`createPaneview`) — a horizontal bar of panes (good for bottom panels).

These share the `createComponent` renderer contract but expose their own smaller APIs (`SplitviewApi`, `GridviewApi`, `PaneviewApi`) — no tabs, docking, or serialization to the same `SerializedDockview` shape.

## Gotchas

- `createComponent` is the **only required** option; without it every panel fails to render.
- Each panel needs a **unique `id`**; ids are used for `referencePanel`, `getPanel`, and serialization.
- The parent element must be **sized** (Dockview auto-resizes via `ResizeObserver`; pass `disableAutoResizing: true` and call `api.layout(w, h)` to size manually).
- Prefer the **API objects** (`api`, `panel.api`, `group.api`) over internal fields.
- `renderer: 'always'` keeps hidden panel DOM mounted (needed for e.g. charts that must stay alive); default `'onlyWhenVisible'` unmounts hidden content.
- Popout windows need `popoutUrl` and run in a separate `window`/`document`.
- Import the CSS once (`dockview/dist/styles/dockview.css`); without it the layout renders unstyled.
