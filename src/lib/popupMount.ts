import { createSignal } from "solid-js";

/**
 * Resolve the document a portaled overlay mounts into, so it opens in the same
 * window as its trigger (a tab can be popped out into its own document).
 */
export function createPopupMount() {
  const [element, setElement] = createSignal<HTMLElement | undefined>(undefined);
  const [mount, setMount] = createSignal<HTMLElement | undefined>(undefined);

  return {
    // Block body: Kobalte infers its polymorphic element type from `ref`.
    ref: (node: HTMLElement) => {
      setElement(node);
    },
    anchor: element,
    refresh: () => {
      setMount(element()?.ownerDocument?.body ?? document.body);
    },
    mount,
  };
}
