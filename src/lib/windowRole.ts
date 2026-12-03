import { getCurrentWindow } from "@tauri-apps/api/window";

/**
 * Which kind of window this webview is. The label is available synchronously, so
 * this is a plain constant (no IPC round-trip before the first paint).
 */
export const windowLabel = getCurrentWindow().label;

/** A project window: the full shell, with its own state. */
export const isProjectWindow = windowLabel === "main" || windowLabel.startsWith("project-");

/** The app-wide Keyboard Shortcuts window: neither a project nor a project view. */
export const isShortcutsWindow = windowLabel === "shortcuts";
