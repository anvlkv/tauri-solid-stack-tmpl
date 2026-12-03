import { createEffect, onCleanup } from "solid-js";

export interface AnchorLifetimeOptions {
  anchor: () => HTMLElement | undefined;
  open: () => boolean;
  onClose: () => void;
}

/**
 * Close a portaled overlay when its trigger leaves the DOM. Kobalte never asks
 * whether the anchor is still attached, and dockview moves a popped-out panel's
 * nodes into another document instead of unmounting them.
 */
export function useAnchorLifetime(options: AnchorLifetimeOptions): void {
  createEffect(() => {
    const anchor = options.anchor();
    if (!anchor || !options.open()) return;

    const doc = anchor.ownerDocument;
    const win = doc.defaultView;
    let stopped = false;

    const check = () => {
      if (!anchor.isConnected || anchor.ownerDocument !== doc) close();
    };
    const observer = new MutationObserver(check);
    const stop = () => {
      if (stopped) return false;
      stopped = true;
      observer.disconnect();
      win?.removeEventListener("blur", close);
      return true;
    };
    const close = () => {
      if (stop()) options.onClose();
    };

    observer.observe(doc, { childList: true, subtree: true });
    win?.addEventListener("blur", close);
    onCleanup(stop);
    check();
  });
}
