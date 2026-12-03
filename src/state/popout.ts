import { invoke } from "../lib/ipc";
import { dockApi } from "./dockApi";

/**
 * Pop a Workbench view out into its own window. Only Tauri/wry creates windows,
 * so the core opens one aliased to this window's state; the tab then closes.
 */
export async function popoutView(view: string): Promise<void> {
  try {
    await invoke("open_popout_window", { view });
    dockApi()?.getPanel(view)?.api.close();
  } catch (err) {
    console.error("could not pop out view", err);
  }
}
