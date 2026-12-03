import { createSignal, untrack } from "solid-js";

/**
 * Themes are data: a base (`dark` / `light`) plus an optional overlay of CSS
 * custom properties. The preference is a mode plus two slots, so `auto` follows
 * the OS while a forced mode pins one slot. App-level chrome, persisted in
 * `localStorage` — not part of any document.
 */

export type ThemeBase = "dark" | "light";
export type ThemeMode = "auto" | "dark" | "light";
export type ThemeSlot = "dark" | "light";

export interface ThemeFile {
  meta: { id: string; name: string; base: ThemeBase };
  /** Optional CSS custom-property overrides (keys may omit `--`). */
  ui?: Record<string, string>;
}

export interface ThemePreference {
  mode: ThemeMode;
  darkThemeId: string;
  lightThemeId: string;
}

export const THEME_MODES: ThemeMode[] = ["auto", "dark", "light"];

const BUILTIN_THEMES: ThemeFile[] = [
  {
    meta: { id: "builtin:graphite", name: "Graphite", base: "dark" },
    ui: { "--accent": "#5898ff", "--accent-2": "#6ea8ff" },
  },
  {
    meta: { id: "builtin:paper", name: "Paper", base: "light" },
    ui: { "--accent": "#2f6fd0", "--accent-2": "#2f6fd0" },
  },
];

const DEFAULT_PREFERENCE: ThemePreference = {
  mode: "dark",
  darkThemeId: "builtin:graphite",
  lightThemeId: "builtin:paper",
};

const STORAGE_KEY = "__APP_SLUG__:theme";

export function themeById(id: string): ThemeFile | undefined {
  return BUILTIN_THEMES.find((theme) => theme.meta.id === id);
}

/** Coerce stored JSON (or a legacy bare mode string) into a valid preference. */
export function normalisePreference(raw: unknown): ThemePreference {
  if (raw === "auto" || raw === "dark" || raw === "light") {
    return { ...DEFAULT_PREFERENCE, mode: raw };
  }
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_PREFERENCE };
  }
  const value = raw as Partial<ThemePreference>;
  return {
    mode: THEME_MODES.includes(value.mode as ThemeMode)
      ? (value.mode as ThemeMode)
      : DEFAULT_PREFERENCE.mode,
    darkThemeId:
      typeof value.darkThemeId === "string" ? value.darkThemeId : DEFAULT_PREFERENCE.darkThemeId,
    lightThemeId:
      typeof value.lightThemeId === "string" ? value.lightThemeId : DEFAULT_PREFERENCE.lightThemeId,
  };
}

function loadPreference(): ThemePreference {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw == null) return { ...DEFAULT_PREFERENCE };
    return normalisePreference(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PREFERENCE };
  }
}

const [themePreference, setThemePreferenceSignal] = createSignal<ThemePreference>(loadPreference());
export { themePreference };

const darkQuery =
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;
const [systemDark, setSystemDark] = createSignal(darkQuery?.matches ?? true);

function activeSlot(): ThemeSlot {
  const mode = themePreference().mode;
  if (mode === "dark") return "dark";
  if (mode === "light") return "light";
  return systemDark() ? "dark" : "light";
}

function activeThemeId(): string {
  const preference = themePreference();
  return activeSlot() === "dark" ? preference.darkThemeId : preference.lightThemeId;
}

export function activeTheme(): ThemeFile {
  const found = themeById(activeThemeId());
  if (found) return found;
  return activeSlot() === "dark" ? BUILTIN_THEMES[0] : BUILTIN_THEMES[1];
}

export function resolvedTheme(): ThemeBase {
  return activeTheme().meta.base;
}

let appliedOverlay: string[] = [];

/** Push the active theme onto the document root (base + `ui` overlay). */
export function applyTheme(): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const theme = activeTheme();
  root.dataset.theme = theme.meta.base;
  for (const name of appliedOverlay) root.style.removeProperty(name);
  appliedOverlay = [];
  for (const [name, value] of Object.entries(theme.ui ?? {})) {
    const property = name.startsWith("--") ? name : `--${name}`;
    root.style.setProperty(property, value);
    appliedOverlay.push(property);
  }
}

// Applied eagerly so a persisted preference never flashes the default.
untrack(() => applyTheme());

darkQuery?.addEventListener("change", (event) => {
  setSystemDark(event.matches);
  applyTheme();
});

function commitPreference(preference: ThemePreference): void {
  setThemePreferenceSignal(preference);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preference));
  } catch {
    // Not persisting is fine; the theme still applies for this session.
  }
  applyTheme();
}

export function setThemeMode(mode: ThemeMode): void {
  commitPreference({ ...themePreference(), mode });
}
