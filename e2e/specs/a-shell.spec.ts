/**
 * A. Shell, tabs, theme and locale — the template's smoke surface.
 *
 * Build first: `npm run tauri build -- --no-bundle`, then `npm run test:e2e`.
 */
import { SEL, TAB, sidebarView, themeMode } from "../support/selectors.ts";
import { waitForApp } from "../support/app.ts";
import { click, count, waitFor, waitForSelector } from "../support/dom.ts";
import { documentLocale, setAppLocale } from "../support/locale.ts";

describe("A. Shell", () => {
  before(async () => {
    await waitForApp();
  });

  it("A1 — renders the fixed regions and the Workbench watermark", async () => {
    for (const region of [SEL.toolbar, SEL.sidebar, SEL.workbench, SEL.status]) {
      expect(await count(region)).toBeGreaterThan(0);
    }
    expect(await count(SEL.watermark)).toBeGreaterThan(0);
  });

  it("A2 — opens views as docked tabs", async () => {
    await click(sidebarView("overview"));
    await waitFor(async () => (await count(TAB)) === 1, "the overview tab did not open");

    await click(sidebarView("settings"));
    await waitFor(async () => (await count(TAB)) === 2, "the settings tab did not open");

    // Selecting an open view focuses it rather than duplicating the tab.
    await click(sidebarView("overview"));
    await waitFor(async () => (await count(TAB)) === 2, "selecting a view duplicated its tab");
  });

  it("A3 — switches the theme", async () => {
    await click(SEL.toolbarTheme);
    await waitForSelector(themeMode("light"), "the theme menu did not open");
    await click(themeMode("light"));
    await waitFor(
      async () => (await browser.execute(() => document.documentElement.dataset.theme)) === "light",
      "the theme did not switch to light",
    );
    await click(themeMode("dark"));
    await waitFor(
      async () => (await browser.execute(() => document.documentElement.dataset.theme)) === "dark",
      "the theme did not switch back to dark",
    );
  });

  it("A4 — switches the language", async () => {
    await setAppLocale("zh-CN");
    expect(await documentLocale()).toBe("zh-CN");
    await setAppLocale("en");
    expect(await documentLocale()).toBe("en");
  });
});
