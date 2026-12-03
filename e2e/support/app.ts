import { SEL } from "./selectors.ts";
import { count, waitFor } from "./dom.ts";

/** The release binary launches a `main` window; make sure it is the active one. */
export async function selectMainWindow(): Promise<void> {
  await browser.tauri.switchWindow("main").catch(() => {});
}

/** Wait until the shell has rendered in the main window. */
export async function waitForApp(): Promise<void> {
  await selectMainWindow();
  await waitFor(
    async () => (await count(SEL.workbench)) > 0,
    "the app shell did not render",
    45_000,
  );
}
