# Architecture

## Two processes, one boundary

A Rust core (all native I/O, window management, the native menu, and the
persisted locale) and a SolidJS frontend (layout, tabs, themes, copy). They talk
only over the Tauri IPC boundary. Every frontend call goes through
`src/lib/ipc.ts`, which exists so the E2E suite has one place to substitute a
command's result.

## Windows

`src-tauri/src/window.rs` keeps a registry by window label.

- `main` / `project-N` — a project window; the full shell.
- `popout-N` — a view of a project (one Workbench tab in its own window). Its
  label is registered against the parent, and `popout_view` tells its frontend
  which view to render.
- `shortcuts` — app-wide, no project state.

`src/lib/windowRole.ts` decides which shell to render, synchronously, from the
window label.

## Tabs

`dockview` is mounted **only** in `src/components/Workbench.tsx`. The tab
registry (`src/state/workbench.ts`) opens one tab per view and raises a
popped-out view instead of duplicating it. Tab content is a Solid root rendered
into the panel element and disposed when dockview unmounts it.

## Themes

Themes are data: a base (`dark` / `light`) plus an optional overlay of CSS
custom properties. `src/styles/base.css` carries the token baseline;
`src/state/themes.ts` resolves the preference (`auto` plus two slots), writes
`data-theme` and the overlay on the root, and persists the choice in
`localStorage`. The font scale writes `--ui-scale`, never CSS `zoom`.

## Localisation

`src/lib/locales.ts` holds the only locale list. The Rust core has the same ids
(`src-tauri/src/i18n.rs`) and a unit test reads the TypeScript file and asserts
the match. The frontend catalogue is one JSON file per namespace and locale; a
unit test asserts key parity between locales and that no string is empty.

The native menu must be localised before any webview exists, so the core
resolves the locale at startup (`sys-locale`, then the saved store preference)
and owns the **View → Language** switch. `set_app_locale` persists the choice,
rebuilds the menu, and broadcasts `app:locale`; the frontend applies it with
i18next and writes `html[lang]` / `html[dir]`.
