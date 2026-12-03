/** Browser-storage helpers for app-level preferences. Storage may be unavailable. */
export function loadBoolPref(key: string, fallback = false): boolean {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : raw === "true";
  } catch {
    return fallback;
  }
}

export function saveBoolPref(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Not persisting is fine; the choice still applies for this session.
  }
}
