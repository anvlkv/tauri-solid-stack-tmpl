import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { createSignal } from "solid-js";

/** Native-menu events the shell reacts to. New Window / Language are handled in Rust. */
const [aboutOpen, setAboutOpen] = createSignal(false);
export { aboutOpen, setAboutOpen };

export function initMenuEvents(): Promise<UnlistenFn> {
  return listen("app:about", () => setAboutOpen(true));
}
