import type { AppInfo } from "../bindings/AppInfo";
import { invoke } from "./ipc";

/** Name and version from the Rust core (the same values the bundle carries). */
export function appInfo(): Promise<AppInfo> {
  return invoke<AppInfo>("app_info");
}
