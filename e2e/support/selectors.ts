/**
 * Stable `data-testid` selectors. Keep this file and the components in lock-step:
 * every constant here must exist in the DOM.
 */
export const SEL = {
  app: '[data-testid="app"]',
  toolbar: '[data-testid="region.toolbar"]',
  sidebar: '[data-testid="region.sidebar"]',
  workbench: '[data-testid="region.workbench"]',
  status: '[data-testid="region.status"]',
  watermark: '[data-testid="workbench.watermark"]',
  popout: '[data-testid="region.popout"]',
  shortcuts: '[data-testid="region.shortcuts"]',
  about: '[data-testid="about.dialog"]',
  toolbarTheme: '[data-testid="toolbar.theme"]',
  aboutOpen: '[data-testid="toolbar.about"]',
  aboutClose: '[data-testid="about.close"]',
} as const;

export function sidebarView(id: string): string {
  return `[data-testid="sidebar.view.${id}"]`;
}

export function themeMode(mode: string): string {
  return `[data-testid="theme.${mode}"]`;
}

/** A dockview tab (the Workbench is the only tabbed area). */
export const TAB = ".dv-tab";
