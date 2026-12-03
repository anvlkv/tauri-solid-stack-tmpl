import { createSignal } from "solid-js";
import { loadBoolPref, saveBoolPref } from "../lib/prefStore";

/**
 * UI preferences. The font scale is applied by writing `--ui-scale` on the root;
 * CSS derives `font-size` and layout tokens from it. We deliberately avoid CSS
 * `zoom`/`transform`: they break canvas DPI math and dockview drag coordinates.
 */

export const FONT_SCALE_MIN = 0.8;
export const FONT_SCALE_MAX = 1.4;
export const FONT_SCALE_STEP = 0.05;

const STORAGE_KEY = "__APP_SLUG__:font-scale";

function clampScale(value: number): number {
  const clamped = Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, value));
  return Number((Math.round(clamped / FONT_SCALE_STEP) * FONT_SCALE_STEP).toFixed(2));
}

function loadScale(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw == null) return 1;
    const value = Number(raw);
    return Number.isFinite(value) ? clampScale(value) : 1;
  } catch {
    return 1;
  }
}

function applyFontScale(scale: number): void {
  if (typeof document !== "undefined") {
    document.documentElement.style.setProperty("--ui-scale", String(scale));
  }
}

const initialScale = loadScale();
const [fontScale, setFontScaleSignal] = createSignal(initialScale);
applyFontScale(initialScale);

export function setFontScale(value: number): void {
  const scale = clampScale(value);
  applyFontScale(scale);
  setFontScaleSignal(scale);
  try {
    localStorage.setItem(STORAGE_KEY, String(scale));
  } catch {
    // Not persisting is fine.
  }
}

export function nudgeFontScale(direction: number): void {
  setFontScale(fontScale() + direction * FONT_SCALE_STEP);
}

export function resetFontScale(): void {
  setFontScale(1);
}

export { fontScale };

const SIDEBAR_KEY = "__APP_SLUG__:sidebar-open";
const [sidebarOpen, setSidebarOpenSignal] = createSignal(loadBoolPref(SIDEBAR_KEY, true));
export { sidebarOpen };

export function setSidebarOpen(open: boolean): void {
  setSidebarOpenSignal(open);
  saveBoolPref(SIDEBAR_KEY, open);
}

export function toggleSidebar(): void {
  setSidebarOpen(!sidebarOpen());
}
